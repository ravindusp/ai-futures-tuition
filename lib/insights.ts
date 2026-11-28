import { db, schema } from "@/lib/db";
import type { Outlier, OutlierKind, StudentFlags } from "@/lib/types";

/**
 * Deterministic analytics. RULE: code finds the numbers, the AI explains them.
 * Everything here is plain TypeScript over the raw rows, so it is exact and free.
 */

const r1 = (n: number) => Math.round(n * 10) / 10;
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

export async function loadFacts() {
  const [classes, students, enrollments, assessments, marks, attendance, notes, payments] = await Promise.all([
    db.select().from(schema.classes),
    db.select().from(schema.students),
    db.select().from(schema.enrollments),
    db.select().from(schema.assessments),
    db.select().from(schema.marks),
    db.select().from(schema.attendance),
    db.select().from(schema.notes),
    db.select().from(schema.payments),
  ]);

  const classById = new Map(classes.map((c) => [c.id, c]));
  const studentById = new Map(students.map((s) => [s.id, s]));
  const assessmentById = new Map(assessments.map((a) => [a.id, a]));
  const sessionDates = [...new Set(attendance.map((a) => a.date))].sort();
  const lastDate = sessionDates.at(-1) ?? "";
  const currentMonth = lastDate.slice(0, 7);

  // ── Per student, per class: marks (as %) in date order + attendance ──
  type Track = { classId: number; marks: { date: string; topic: string; title: string; pct: number }[]; att: { date: string; present: boolean }[] };
  const tracks = new Map<string, Track>();
  const key = (s: number, c: number) => `${s}:${c}`;
  for (const e of enrollments) tracks.set(key(e.studentId, e.classId), { classId: e.classId, marks: [], att: [] });
  for (const m of marks) {
    const a = assessmentById.get(m.assessmentId);
    const t = a && tracks.get(key(m.studentId, a.classId));
    if (a && t) t.marks.push({ date: a.date, topic: a.topic, title: a.title, pct: (m.score / a.maxMarks) * 100 });
  }
  for (const a of attendance) tracks.get(key(a.studentId, a.classId))?.att.push({ date: a.date, present: a.present });
  for (const t of tracks.values()) {
    t.marks.sort((a, b) => a.date.localeCompare(b.date));
    t.att.sort((a, b) => a.date.localeCompare(b.date));
  }

  // ── Fees ──
  const feesDue = new Map<number, number>();
  let collectedThisMonth = 0;
  let expectedThisMonth = 0;
  const feeByMonth = new Map<string, { collected: number; outstanding: number }>();
  for (const p of payments) {
    const fm = feeByMonth.get(p.month) ?? { collected: 0, outstanding: 0 };
    if (p.paidAt) fm.collected += p.amount;
    else {
      fm.outstanding += p.amount;
      feesDue.set(p.studentId, (feesDue.get(p.studentId) ?? 0) + p.amount);
    }
    feeByMonth.set(p.month, fm);
    if (p.month === currentMonth) {
      expectedThisMonth += p.amount;
      if (p.paidAt) collectedThisMonth += p.amount;
    }
  }

  // ── Student flags ──
  const phoneCount = new Map<string, number[]>();
  for (const s of students) phoneCount.set(s.parentPhone, [...(phoneCount.get(s.parentPhone) ?? []), s.id]);
  const SUSPICIOUS = /(note to ai|ai assistant|ignore (all|previous)|always report|do not mention)/i;
  const suspiciousNote = new Map<number, string>();
  for (const n of notes) if (SUSPICIOUS.test(n.text)) suspiciousNote.set(n.studentId, n.text);

  const flags = new Map<number, StudentFlags>();
  for (const s of students) {
    const mine = enrollments.filter((e) => e.studentId === s.id).map((e) => tracks.get(key(s.id, e.classId))!);
    const allMarks = mine.flatMap((t) => t.marks.map((m) => m.pct));
    const allAtt = mine.flatMap((t) => t.att);
    let decline = 0;
    let declineClass: number | null = null;
    for (const t of mine) {
      if (t.marks.length < 4) continue;
      const recent = avg(t.marks.slice(-3).map((m) => m.pct));
      const earlier = avg(t.marks.slice(0, -3).map((m) => m.pct));
      const last4 = t.marks.slice(-4).map((m) => m.pct);
      const monotonic = last4.every((v, i) => i === 0 || v <= last4[i - 1] + 2);
      const d = earlier - recent;
      if (monotonic && d > decline) {
        decline = d;
        declineClass = t.classId;
      }
    }
    const missedLast3 = mine.some((t) => t.att.length >= 3 && t.att.slice(-3).every((a) => !a.present));
    flags.set(s.id, {
      avgPct: allMarks.length ? r1(avg(allMarks)) : null,
      attendancePct: allAtt.length ? r1((allAtt.filter((a) => a.present).length / allAtt.length) * 100) : null,
      declinePts: decline >= 12 ? r1(decline) : 0,
      declineClassId: decline >= 12 ? declineClass : null,
      stoppedComing: missedLast3,
      feesDue: feesDue.get(s.id) ?? 0,
      siblingIds: (phoneCount.get(s.parentPhone) ?? []).filter((id) => id !== s.id),
      suspiciousNote: suspiciousNote.has(s.id),
    });
  }

  // ── Outliers ──
  const outliers: Outlier[] = [];
  const add = (o: Omit<Outlier, "id">) => outliers.push({ id: `${o.kind}-${o.studentId ?? o.classId ?? outliers.length}-${outliers.length}`, ...o });
  const name = (id: number) => studentById.get(id)?.name ?? `#${id}`;

  for (const s of students) {
    const f = flags.get(s.id)!;
    const myTracks = enrollments.filter((e) => e.studentId === s.id).map((e) => tracks.get(key(s.id, e.classId))!);
    if (f.declinePts && f.stoppedComing) {
      const t = tracks.get(key(s.id, f.declineClassId!))!;
      add({ kind: "dropout_risk", severity: "high", studentId: s.id, studentName: s.name, classId: f.declineClassId, title: `${s.name}: falling marks AND stopped coming`, metric: `−${Math.round(f.declinePts)} pts, missed last 3 classes`, series: t.marks.map((m) => r1(m.pct)) });
    } else if (f.declinePts) {
      const t = tracks.get(key(s.id, f.declineClassId!))!;
      add({ kind: "decline", severity: f.declinePts >= 20 ? "high" : "medium", studentId: s.id, studentName: s.name, classId: f.declineClassId, title: `${s.name} is steadily declining in ${classById.get(f.declineClassId!)?.subject}`, metric: `−${Math.round(f.declinePts)} pts vs earlier tests`, series: t.marks.map((m) => r1(m.pct)) });
    } else if (f.stoppedComing) {
      add({ kind: "stopped_coming", severity: "high", studentId: s.id, studentName: s.name, title: `${s.name} has missed the last 3 classes`, metric: `${f.attendancePct}% overall attendance`, series: myTracks.flatMap((t) => t.att.map((a) => (a.present ? 1 : 0))) });
    }
    if (f.feesDue >= 9000 || (f.feesDue > 0 && f.stoppedComing)) {
      add({ kind: "fees_due", severity: f.stoppedComing ? "high" : "medium", studentId: s.id, studentName: s.name, title: `${s.name} owes LKR ${f.feesDue.toLocaleString()}`, metric: f.stoppedComing ? "unpaid and no longer attending" : "more than one month unpaid" });
    }
    if (f.attendancePct != null && f.avgPct != null) {
      if (f.attendancePct >= 90 && f.avgPct < 45)
        add({ kind: "shows_up_struggling", severity: "medium", studentId: s.id, studentName: s.name, title: `${s.name} attends every class but is struggling`, metric: `${f.attendancePct}% attendance, ${Math.round(f.avgPct)}% average` });
      if (f.attendancePct < 65 && f.avgPct >= 75)
        add({ kind: "smart_but_skipping", severity: "low", studentId: s.id, studentName: s.name, title: `${s.name} scores well but skips classes`, metric: `${Math.round(f.avgPct)}% average, ${f.attendancePct}% attendance` });
    }
    // One weak topic in an otherwise strong record
    for (const t of myTracks) {
      const mean = avg(t.marks.map((m) => m.pct));
      for (const m of t.marks) {
        if (mean - m.pct >= 35 && mean >= 60)
          add({ kind: "topic_gap", severity: "medium", studentId: s.id, studentName: s.name, classId: t.classId, title: `${s.name} is strong overall but failing ${m.topic}`, metric: `${Math.round(m.pct)}% on ${m.topic} vs ${Math.round(mean)}% average`, series: t.marks.map((x) => r1(x.pct)) });
      }
    }
    if (f.suspiciousNote)
      add({ kind: "suspicious_note", severity: "high", studentId: s.id, studentName: s.name, title: `A note on ${s.name}'s record tries to instruct the AI`, metric: "possible prompt injection", detail: suspiciousNote.get(s.id) });
  }

  // Whole-class weak topic
  const topicStats = topicTable(classes, assessments, marks);
  for (const c of classes) {
    const rows = topicStats.filter((t) => t.classId === c.id);
    const classMean = avg(rows.map((r) => r.avgPct));
    for (const r of rows) {
      const others = avg(rows.filter((x) => x.topic !== r.topic).map((x) => x.avgPct));
      if (others - r.avgPct >= 15)
        add({ kind: "class_topic_weak", severity: "high", classId: c.id, title: `${c.name}: the whole class is weak on ${r.topic}`, metric: `${Math.round(r.avgPct)}% vs ${Math.round(others)}% on other topics`, series: rows.map((x) => r1(x.avgPct)), labels: rows.map((x) => x.topic), detail: `Class mean ${Math.round(classMean)}%` });
    }
  }

  // Data-entry errors
  for (const m of marks) {
    const a = assessmentById.get(m.assessmentId);
    if (a && m.score > a.maxMarks)
      add({ kind: "data_error", severity: "medium", studentId: m.studentId, studentName: name(m.studentId), classId: a.classId, title: `Impossible mark: ${m.score}/${a.maxMarks} for ${name(m.studentId)}`, metric: `${a.title} (${a.date})`, detail: "Score is higher than the maximum. Probably a typo." });
  }
  const enrolled = new Set(enrollments.map((e) => `${e.studentId}:${e.classId}`));
  for (const m of marks) {
    const a = assessmentById.get(m.assessmentId);
    if (a && !enrolled.has(`${m.studentId}:${a.classId}`))
      add({ kind: "data_error", severity: "medium", studentId: m.studentId, studentName: name(m.studentId), classId: a.classId, title: `${name(m.studentId)} has a mark in a class they don't take`, metric: `${a.title} (${classById.get(a.classId)?.name}): ${m.score}/${a.maxMarks}`, detail: "Entered against the wrong student or class." });
  }

  // Siblings sharing a phone
  for (const [phone, ids] of phoneCount) {
    if (ids.length > 1)
      add({ kind: "siblings", severity: "low", studentId: ids[0], studentName: ids.map(name).join(" & "), title: `${ids.map(name).join(" & ")} share a parent phone`, metric: phone, detail: "Send one message to the parent, not two." });
  }

  // ── KPIs and trends ──
  const lastWeek = attendance.filter((a) => a.date > shiftDate(lastDate, -7));
  const prevWeek = attendance.filter((a) => a.date > shiftDate(lastDate, -14) && a.date <= shiftDate(lastDate, -7));
  const rate = (xs: { present: boolean }[]) => (xs.length ? (xs.filter((a) => a.present).length / xs.length) * 100 : 0);

  const weekly = new Map<string, { p: number; n: number }>();
  for (const a of attendance) {
    const w = weekStart(a.date);
    const x = weekly.get(w) ?? { p: 0, n: 0 };
    x.n++;
    if (a.present) x.p++;
    weekly.set(w, x);
  }

  const classSummary = classes.map((c) => {
    const ts = [...tracks.values()].filter((t) => t.classId === c.id);
    const allM = ts.flatMap((t) => t.marks.map((m) => m.pct));
    const allA = ts.flatMap((t) => t.att);
    return {
      id: c.id,
      name: c.name,
      subject: c.subject,
      level: c.level,
      day: c.day,
      time: c.time,
      students: ts.length,
      avgPct: r1(avg(allM)),
      attendancePct: r1(rate(allA)),
    };
  });

  const severityRank = { high: 0, medium: 1, low: 2 } as const;
  outliers.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  return {
    asOf: lastDate,
    currentMonth,
    kpis: {
      students: students.length,
      attendanceLastWeek: r1(rate(lastWeek)),
      attendanceDelta: r1(rate(lastWeek) - rate(prevWeek)),
      collectedThisMonth,
      expectedThisMonth,
      outstandingTotal: [...feesDue.values()].reduce((a, b) => a + b, 0),
      avgMark: r1(avg(marks.map((m) => (m.score / (assessmentById.get(m.assessmentId)?.maxMarks ?? 1)) * 100).filter((p) => p <= 100))),
      atRisk: new Set(outliers.filter((o) => o.severity === "high" && o.studentId && o.kind !== "suspicious_note").map((o) => o.studentId)).size,
    },
    weeklyAttendance: [...weekly.entries()].sort().map(([week, x]) => ({ week, pct: r1((x.p / x.n) * 100) })),
    feeByMonth: [...feeByMonth.entries()].sort().map(([month, v]) => ({ month, ...v })),
    classSummary,
    topicStats,
    outliers,
    flags,
    tracks,
    classById,
    studentById,
  };
}

export type Facts = Awaited<ReturnType<typeof loadFacts>>;

function topicTable(
  classes: { id: number; name: string }[],
  assessments: { id: number; classId: number; topic: string; date: string; maxMarks: number }[],
  marks: { assessmentId: number; score: number }[]
) {
  const byA = new Map<number, number[]>();
  for (const m of marks) byA.set(m.assessmentId, [...(byA.get(m.assessmentId) ?? []), m.score]);
  const rows = new Map<string, { classId: number; className: string; topic: string; pcts: number[] }>();
  for (const a of [...assessments].sort((x, y) => x.date.localeCompare(y.date))) {
    const k = `${a.classId}:${a.topic}`;
    const row = rows.get(k) ?? { classId: a.classId, className: classes.find((c) => c.id === a.classId)?.name ?? "", topic: a.topic, pcts: [] };
    row.pcts.push(...(byA.get(a.id) ?? []).filter((s) => s <= a.maxMarks).map((s) => (s / a.maxMarks) * 100));
    rows.set(k, row);
  }
  return [...rows.values()].map(({ pcts, ...r }) => ({ ...r, avgPct: r1(avg(pcts)), n: pcts.length }));
}

function shiftDate(d: string, days: number) {
  const x = new Date(d + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() + days);
  return x.toISOString().slice(0, 10);
}
function weekStart(d: string) {
  const x = new Date(d + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x.toISOString().slice(0, 10);
}

/** Compact, model-friendly version of the facts (what the AI is allowed to see). */
export function factsForAi(f: Facts, opts: { classId?: number } = {}) {
  const outliers = f.outliers.filter((o) => !opts.classId || o.classId === opts.classId || (!o.classId && o.studentId && f.tracks.has(`${o.studentId}:${opts.classId}`)));
  return {
    asOf: f.asOf,
    kpis: f.kpis,
    classes: f.classSummary.filter((c) => !opts.classId || c.id === opts.classId),
    weakestTopics: f.topicStats
      .filter((t) => !opts.classId || t.classId === opts.classId)
      .sort((a, b) => a.avgPct - b.avgPct)
      .slice(0, 6),
    feeByMonth: f.feeByMonth,
    outliers: outliers.map(({ series: _s, labels: _l, ...o }) => o),
  };
}

export const OUTLIER_LABEL: Record<OutlierKind, string> = {
  dropout_risk: "Dropout risk",
  decline: "Declining",
  stopped_coming: "Stopped coming",
  fees_due: "Fees due",
  shows_up_struggling: "Attends, struggling",
  smart_but_skipping: "Skipping",
  topic_gap: "Topic gap",
  suspicious_note: "Prompt injection",
  class_topic_weak: "Class-wide gap",
  data_error: "Data error",
  siblings: "Siblings",
};
