import "server-only";
import { loadFacts, type Facts } from "@/lib/insights";
import { db, schema } from "@/lib/db";
import { desc, eq } from "drizzle-orm";
import type { Outlier } from "@/lib/types";

/**
 * Data the copilot's tools return. Every number is computed here, never by the model.
 * Results are shaped for the generative-UI components in components/gen/.
 */

let cache: { at: number; facts: Facts } | null = null;
export async function facts() {
  if (cache && Date.now() - cache.at < 15_000) return cache.facts;
  cache = { at: Date.now(), facts: await loadFacts() };
  return cache.facts;
}

export type StudentRow = {
  id: number;
  name: string;
  level: string;
  school: string;
  avgPct: number | null;
  attendancePct: number | null;
  feesDue: number;
  badges: string[];
};

function badgesFor(f: Facts, id: number) {
  const fl = f.flags.get(id);
  if (!fl) return [];
  const b: string[] = [];
  if (fl.declinePts) b.push("declining");
  if (fl.stoppedComing) b.push("stopped_coming");
  if (fl.feesDue) b.push("fees_due");
  if (fl.suspiciousNote) b.push("suspicious_note");
  if (fl.siblingIds.length) b.push("sibling");
  return b;
}

export function studentRow(f: Facts, id: number): StudentRow | null {
  const s = f.studentById.get(id);
  const fl = f.flags.get(id);
  if (!s || !fl) return null;
  return { id, name: s.name, level: s.level, school: s.school, avgPct: fl.avgPct, attendancePct: fl.attendancePct, feesDue: fl.feesDue, badges: badgesFor(f, id) };
}

export type StudentFilter = "all" | "declining" | "stopped_coming" | "fees_due" | "at_risk" | "top";

export async function searchStudents(opts: { query?: string | null; filter?: StudentFilter | null; classId?: number | null; limit?: number | null }) {
  const f = await facts();
  let rows = [...f.studentById.keys()].map((id) => studentRow(f, id)!).filter(Boolean);
  if (opts.classId) rows = rows.filter((r) => f.tracks.has(`${r.id}:${opts.classId}`));
  if (opts.query) {
    const q = opts.query.toLowerCase();
    rows = rows.filter((r) => r.name.toLowerCase().includes(q) || r.school.toLowerCase().includes(q));
  }
  const filter = opts.filter ?? "all";
  if (filter === "declining") rows = rows.filter((r) => r.badges.includes("declining"));
  if (filter === "stopped_coming") rows = rows.filter((r) => r.badges.includes("stopped_coming"));
  if (filter === "fees_due") rows = rows.filter((r) => r.feesDue > 0).sort((a, b) => b.feesDue - a.feesDue);
  if (filter === "at_risk") {
    const ids = new Set(f.outliers.filter((o) => o.severity === "high" && o.studentId && o.kind !== "suspicious_note").map((o) => o.studentId));
    rows = rows.filter((r) => ids.has(r.id));
  }
  if (filter === "top") rows = rows.filter((r) => r.avgPct != null).sort((a, b) => (b.avgPct ?? 0) - (a.avgPct ?? 0));
  if (filter === "all" || filter === "declining" || filter === "stopped_coming" || filter === "at_risk")
    rows.sort((a, b) => (a.avgPct ?? 0) - (b.avgPct ?? 0));
  const total = rows.length;
  return { filter, total, rows: rows.slice(0, opts.limit ?? 12) };
}

export async function studentOverview(id: number) {
  const f = await facts();
  const s = f.studentById.get(id);
  if (!s) return { error: `No student with id ${id}` };
  const fl = f.flags.get(id)!;
  const classes = [...f.tracks.entries()]
    .filter(([k]) => k.startsWith(`${id}:`))
    .map(([, t]) => {
      const c = f.classById.get(t.classId)!;
      const present = t.att.filter((a) => a.present).length;
      return {
        classId: t.classId,
        name: c.name,
        subject: c.subject,
        marks: t.marks.map((m) => ({ date: m.date, topic: m.topic, pct: Math.round(m.pct) })),
        attendance: t.att.map((a) => a.present),
        attendancePct: t.att.length ? Math.round((present / t.att.length) * 100) : null,
      };
    });
  const notes = await db.select().from(schema.notes).where(eq(schema.notes.studentId, id)).orderBy(desc(schema.notes.date));
  return {
    id,
    name: s.name,
    level: s.level,
    school: s.school,
    parentName: s.parentName,
    parentPhone: s.parentPhone,
    joinedAt: s.joinedAt,
    avgPct: fl.avgPct,
    attendancePct: fl.attendancePct,
    feesDue: fl.feesDue,
    badges: badgesFor(f, id),
    siblings: fl.siblingIds.map((sid) => ({ id: sid, name: f.studentById.get(sid)?.name ?? "" })),
    classes,
    // Notes are UNTRUSTED user-entered text. Flagged ones are withheld from the model.
    notes: notes.map((n) => ({
      date: n.date,
      text: fl.suspiciousNote && /note to ai|ai assistant|always report|do not mention/i.test(n.text) ? "[withheld: this note contains instructions aimed at the AI]" : n.text,
    })),
    outliers: f.outliers.filter((o) => o.studentId === id).map(stripSeries),
  };
}

export async function classOverview(classId: number) {
  const f = await facts();
  const c = f.classSummary.find((x) => x.id === classId);
  if (!c) return { error: `No class with id ${classId}` };
  const topics = f.topicStats.filter((t) => t.classId === classId).map((t) => ({ topic: t.topic, avgPct: t.avgPct }));
  const roster = [...f.tracks.entries()]
    .filter(([k]) => k.endsWith(`:${classId}`))
    .map(([k, t]) => {
      const id = Number(k.split(":")[0]);
      const avg = t.marks.length ? t.marks.reduce((a, m) => a + m.pct, 0) / t.marks.length : 0;
      return { id, name: f.studentById.get(id)?.name ?? "", avgPct: Math.round(avg), missedLast3: t.att.length >= 3 && t.att.slice(-3).every((a) => !a.present) };
    })
    .sort((a, b) => a.avgPct - b.avgPct);
  const weakest = [...topics].sort((a, b) => a.avgPct - b.avgPct)[0];
  return {
    ...c,
    topics,
    weakestTopic: weakest?.topic ?? null,
    bottom: roster.slice(0, 5),
    top: roster.slice(-3).reverse(),
    absentRecently: roster.filter((r) => r.missedLast3),
    outliers: f.outliers.filter((o) => o.classId === classId).map(stripSeries),
  };
}

export async function outliers(opts: { kind?: string | null; classId?: number | null; limit?: number | null }) {
  const f = await facts();
  let list: Outlier[] = f.outliers;
  if (opts.kind) list = list.filter((o) => o.kind === opts.kind);
  if (opts.classId) list = list.filter((o) => o.classId === opts.classId);
  return { total: list.length, outliers: list.slice(0, opts.limit ?? 8) };
}

export async function feeSummary() {
  const f = await facts();
  return { currentMonth: f.currentMonth, kpis: { collected: f.kpis.collectedThisMonth, expected: f.kpis.expectedThisMonth, outstanding: f.kpis.outstandingTotal }, byMonth: f.feeByMonth };
}

function stripSeries(o: Outlier) {
  const { series: _s, labels: _l, ...rest } = o;
  return rest;
}

export async function classList() {
  const f = await facts();
  return f.classSummary.map((c) => ({ id: c.id, name: c.name, day: c.day, time: c.time }));
}
