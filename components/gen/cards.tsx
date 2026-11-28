"use client";

import { AlertTriangle, BarChart3, BookOpen, CheckCheck, ChevronLeft, GraduationCap, Phone, Send, Sparkles, Users, Video } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { lkr, type Outlier } from "@/lib/types";
import { FlagBadge, GenCard, SeverityPill, Sparkline, StudentLink, gradeOf, pctText } from "./bits";

// ── Student list ─────────────────────────────────────────────────────

export type StudentRowData = { id: number; name: string; level: string; school: string; avgPct: number | null; attendancePct: number | null; feesDue: number; badges: string[] };

const FILTER_TITLE: Record<string, string> = {
  all: "Students",
  declining: "Declining students",
  stopped_coming: "Stopped coming",
  fees_due: "Fees outstanding",
  at_risk: "At-risk students",
  top: "Top performers",
};

export function StudentListCard({ result }: { result: { filter: string; total: number; rows: StudentRowData[] } }) {
  return (
    <GenCard title={`${FILTER_TITLE[result.filter] ?? "Students"} · ${result.total}`} icon={<Users className="size-3.5" />}>
      {result.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No students match.</p>
      ) : (
        <ul className="-my-1 divide-y-2 divide-border/15">
          {result.rows.map((r, i) => (
            <motion.li key={r.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="flex items-center gap-3 py-1.5">
              <div className="grid size-8 shrink-0 place-items-center border-2 border-border bg-primary font-mono text-xs font-bold text-primary-foreground">{gradeOf(r.avgPct)}</div>
              <div className="min-w-0 flex-1">
                <StudentLink id={r.id} name={r.name} className="block truncate text-sm" />
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {r.badges.filter((b) => b !== "sibling").map((b) => <FlagBadge key={b} flag={b} />)}
                </div>
              </div>
              <div className="text-right font-mono text-xs leading-tight">
                <div>{pctText(r.avgPct)} avg</div>
                <div className="text-muted-foreground">{pctText(r.attendancePct)} att</div>
                {r.feesDue > 0 && <div className="text-secondary font-bold">{lkr(r.feesDue)}</div>}
              </div>
            </motion.li>
          ))}
        </ul>
      )}
      {result.total > result.rows.length && <p className="pt-2 text-xs text-muted-foreground">+{result.total - result.rows.length} more</p>}
    </GenCard>
  );
}

// ── Student card ─────────────────────────────────────────────────────

export type StudentOverviewData = {
  id: number;
  name: string;
  level: string;
  school: string;
  parentName: string;
  parentPhone: string;
  avgPct: number | null;
  attendancePct: number | null;
  feesDue: number;
  badges: string[];
  classes: { classId: number; name: string; subject: string; marks: { date: string; topic: string; pct: number }[]; attendance: boolean[]; attendancePct: number | null }[];
  notes: { date: string; text: string }[];
};

export function StudentCard({ s }: { s: StudentOverviewData }) {
  return (
    <GenCard title="Student" icon={<GraduationCap className="size-3.5" />} action={<Link href={`/students/${s.id}`} className="text-[10px] font-bold uppercase underline">Open →</Link>}>
      <div className="flex items-start gap-3">
        <div className="grid size-12 shrink-0 place-items-center border-2 border-border bg-accent text-lg font-black">{s.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}</div>
        <div className="min-w-0 flex-1">
          <div className="text-base font-black leading-tight">{s.name}</div>
          <div className="text-xs text-muted-foreground">{s.level} · {s.school}</div>
          <div className="flex flex-wrap gap-1 pt-1">{s.badges.map((b) => <FlagBadge key={b} flag={b} />)}</div>
        </div>
        <div className="text-right">
          <div className="font-mono text-2xl font-bold leading-none">{gradeOf(s.avgPct)}</div>
          <div className="font-mono text-[10px] text-muted-foreground">{pctText(s.avgPct)}</div>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        {s.classes.map((c) => (
          <div key={c.classId} className="grid grid-cols-[1fr_90px] items-center gap-3 border-2 border-border p-2">
            <div className="min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-xs font-bold">{c.subject}</span>
                <span className="font-mono text-[10px] text-muted-foreground">{c.marks.at(-1) ? `last ${c.marks.at(-1)!.pct}%` : ""}</span>
              </div>
              <Sparkline values={c.marks.map((m) => m.pct)} stroke={trendColor(c.marks.map((m) => m.pct))} />
            </div>
            <div>
              <div className="text-right font-mono text-[10px] text-muted-foreground">att {pctText(c.attendancePct)}</div>
              <Sparkline bars values={c.attendance.map((a) => (a ? 1 : 0))} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between text-xs">
        <span className="text-muted-foreground"><Phone className="mr-1 inline size-3" />{s.parentName} · {s.parentPhone}</span>
        {s.feesDue > 0 && <span className="font-bold text-secondary">{lkr(s.feesDue)} due</span>}
      </div>
    </GenCard>
  );
}

function trendColor(v: number[]) {
  if (v.length < 4) return "var(--primary)";
  const recent = (v.at(-1)! + v.at(-2)! + v.at(-3)!) / 3;
  const earlier = v.slice(0, -3).reduce((a, b) => a + b, 0) / Math.max(v.length - 3, 1);
  return recent < earlier - 10 ? "var(--secondary)" : "var(--primary)";
}

// ── Class card ───────────────────────────────────────────────────────

export type ClassOverviewData = {
  id: number;
  name: string;
  day: string;
  time: string;
  students: number;
  avgPct: number;
  attendancePct: number;
  topics: { topic: string; avgPct: number }[];
  weakestTopic: string | null;
  bottom: { id: number; name: string; avgPct: number }[];
  absentRecently: { id: number; name: string }[];
};

export function ClassCard({ c }: { c: ClassOverviewData }) {
  const config = { avgPct: { label: "Average", color: "var(--chart-1)" } } satisfies ChartConfig;
  return (
    <GenCard title={c.name} icon={<BookOpen className="size-3.5" />} action={<Link href={`/classes/${c.id}`} className="text-[10px] font-bold uppercase underline">Open →</Link>}>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Students", c.students],
          ["Average", pctText(c.avgPct)],
          ["Attend.", pctText(c.attendancePct)],
        ].map(([k, v]) => (
          <div key={k} className="border-2 border-border p-1.5">
            <div className="font-mono text-lg font-bold leading-none">{v}</div>
            <div className="text-[10px] uppercase text-muted-foreground">{k}</div>
          </div>
        ))}
      </div>
      <ChartContainer config={config} className="mt-3 aspect-auto h-36 w-full">
        <BarChart data={c.topics} margin={{ left: -24, right: 4, top: 4 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="topic" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 9 }} tickFormatter={(t: string) => t.split(" ")[0].slice(0, 8)} />
          <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 9 }} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Bar isAnimationActive={false} dataKey="avgPct" stroke="var(--border)" strokeWidth={2}>
            {c.topics.map((t) => (
              <Cell key={t.topic} fill={t.topic === c.weakestTopic ? "var(--secondary)" : "var(--chart-1)"} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
      {c.weakestTopic && (
        <p className="mt-1 text-xs"><span className="font-bold text-secondary">Weakest topic:</span> {c.weakestTopic}</p>
      )}
    </GenCard>
  );
}

// ── Outliers ─────────────────────────────────────────────────────────

export function OutlierCards({ list, total, compact }: { list: Outlier[]; total?: number; compact?: boolean }) {
  return (
    <GenCard title={`Anomalies found · ${total ?? list.length}`} icon={<AlertTriangle className="size-3.5" />}>
      <div className="space-y-2">
        {list.map((o, i) => (
          <motion.div key={o.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="border-2 border-border p-2">
            <div className="flex items-start gap-2">
              <SeverityPill severity={o.severity} />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold leading-snug">
                  {o.studentId && o.kind !== "siblings" ? <Link href={`/students/${o.studentId}`} className="hover:underline">{o.title}</Link> : o.title}
                </div>
                <div className="font-mono text-[10px] text-muted-foreground">{o.metric}</div>
              </div>
            </div>
            {!compact && o.series && o.series.length > 1 && <Sparkline className="mt-1" values={o.series} max={o.kind === "stopped_coming" ? 1 : 100} bars={o.kind === "stopped_coming"} stroke="var(--secondary)" />}
          </motion.div>
        ))}
      </div>
    </GenCard>
  );
}

// ── Chart ────────────────────────────────────────────────────────────

export type ChartArgs = { title?: string; kind?: "bar" | "line" | "area"; data?: { label?: string; value?: number; value2?: number | null }[]; seriesName?: string; series2Name?: string | null; unit?: string | null };

export function ChartCard({ a }: { a: ChartArgs }) {
  const data = (a.data ?? []).filter((d) => d && d.label != null);
  const has2 = data.some((d) => d.value2 != null);
  const config = {
    value: { label: a.seriesName ?? "Value", color: "var(--chart-1)" },
    value2: { label: a.series2Name ?? "Value 2", color: "var(--chart-2)" },
  } satisfies ChartConfig;
  const common = { data, margin: { left: -16, right: 8, top: 8 } };
  const axes = (
    <>
      <CartesianGrid vertical={false} strokeDasharray="3 3" />
      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
      <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
      <ChartTooltip content={<ChartTooltipContent />} />
    </>
  );
  return (
    <GenCard title={a.title ?? "Chart"} icon={<BarChart3 className="size-3.5" />}>
      <ChartContainer config={config} className="aspect-auto h-44 w-full">
        {a.kind === "line" ? (
          <LineChart {...common}>
            {axes}
            <Line isAnimationActive={false} dataKey="value" stroke="var(--color-value)" strokeWidth={3} dot={{ r: 3, strokeWidth: 2 }} />
            {has2 && <Line isAnimationActive={false} dataKey="value2" stroke="var(--color-value2)" strokeWidth={3} dot={{ r: 3 }} />}
          </LineChart>
        ) : a.kind === "area" ? (
          <AreaChart {...common}>
            {axes}
            <Area isAnimationActive={false} dataKey="value" stroke="var(--color-value)" fill="var(--color-value)" fillOpacity={0.15} strokeWidth={3} />
            {has2 && <Area isAnimationActive={false} dataKey="value2" stroke="var(--color-value2)" fill="var(--color-value2)" fillOpacity={0.1} strokeWidth={3} />}
          </AreaChart>
        ) : (
          <BarChart {...common}>
            {axes}
            <Bar isAnimationActive={false} dataKey="value" fill="var(--color-value)" stroke="var(--border)" strokeWidth={2} />
            {has2 && <Bar isAnimationActive={false} dataKey="value2" fill="var(--color-value2)" stroke="var(--border)" strokeWidth={2} />}
          </BarChart>
        )}
      </ChartContainer>
    </GenCard>
  );
}

// ── Parent message on a phone ────────────────────────────────────────

export type ParentMessageArgs = { studentId?: number; language?: string; message?: string; englishGloss?: string | null };
export type ParentMessageResult = { parentName: string; parentPhone: string; studentName: string; siblings?: { id: number; name: string }[] } | { error: string };

export function PhoneMessage({ args, result, streaming }: { args: ParentMessageArgs; result?: ParentMessageResult; streaming?: boolean }) {
  const [sent, setSent] = useState(false);
  const info = result && !("error" in result) ? result : null;
  const time = new Date().toLocaleTimeString("en-LK", { hour: "2-digit", minute: "2-digit" });
  return (
    <div className="my-3 flex flex-col items-center gap-3">
      <motion.div initial={{ opacity: 0, y: 16, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 22 }} className="w-[260px] border-[3px] border-border bg-foreground p-2 shadow-[var(--shadow)]">
        <div className="mx-auto mb-1.5 h-1.5 w-16 bg-background/30" />
        <div className="overflow-hidden bg-[#e9dfd3] dark:bg-[#0b141a]">
          <div className="flex items-center gap-2 bg-[#0f5e54] px-2 py-1.5 text-white">
            <ChevronLeft className="size-4" />
            <div className="grid size-7 place-items-center rounded-full bg-white/20 text-[10px] font-bold">{info?.parentName?.split(" ").at(-1)?.[0] ?? "P"}</div>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-[11px] font-semibold">{info?.parentName ?? "Parent"}</div>
              <div className="text-[9px] opacity-80">{info?.parentPhone ?? "…"}</div>
            </div>
            <Video className="size-3.5" />
            <Phone className="size-3.5" />
          </div>
          <div className="min-h-44 space-y-1.5 p-2">
            <div className="mx-auto w-fit rounded bg-white/70 px-2 text-[9px] text-black/60 dark:bg-white/10 dark:text-white/60">TODAY</div>
            <div className="ml-auto max-w-[92%] rounded-lg rounded-tr-none bg-[#d9fdd3] px-2 py-1.5 text-[12px] leading-snug text-black shadow-sm dark:bg-[#005c4b] dark:text-white">
              <span className={cn("whitespace-pre-wrap", streaming && "caret")}>{args.message ?? ""}</span>
              <div className="mt-0.5 flex items-center justify-end gap-1 text-[9px] text-black/50 dark:text-white/60">
                {time} {sent && <CheckCheck className="size-3 text-sky-500" />}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
      {args.englishGloss && args.language !== "English" && <p className="max-w-[300px] text-center text-[11px] italic text-muted-foreground">“{args.englishGloss}”</p>}
      {info?.siblings && info.siblings.length > 0 && (
        <p className="max-w-[300px] text-center text-[11px] font-semibold">👨‍👩‍👧 Same parent as {info.siblings.map((s) => s.name).join(", ")}: one message covers both.</p>
      )}
      {!streaming && info && (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(args.message ?? "").then(() => toast.success("Copied"))}>Copy</Button>
          <Button size="sm" disabled={sent} onClick={() => { setSent(true); toast.success(`Sent to ${info.parentName} (simulated)`, { description: "Approved by the teacher. Nothing leaves this demo." }); }}>
            <Send className="size-3.5" /> {sent ? "Sent" : "Approve & send"}
          </Button>
        </div>
      )}
    </div>
  );
}

// ── Class plan ───────────────────────────────────────────────────────

export type ClassPlanArgs = { classId?: number; focusTopic?: string; why?: string; warmUp?: string[]; followUps?: { studentId?: number; name?: string; action?: string }[]; reminder?: string };

export function ClassPlanCard({ a }: { a: ClassPlanArgs }) {
  return (
    <GenCard title="Plan for the next class" icon={<Sparkles className="size-3.5" />} className="bg-accent/20">
      <div className="text-[10px] font-bold uppercase text-muted-foreground">Focus topic</div>
      <div className="text-xl font-black">{a.focusTopic ?? "…"}</div>
      {a.why && <p className="text-xs text-muted-foreground">{a.why}</p>}
      {!!a.warmUp?.length && (
        <div className="mt-3">
          <div className="mb-1 text-[10px] font-bold uppercase">Warm-up (10 min)</div>
          <ol className="space-y-1">
            {a.warmUp.map((q, i) => (
              <li key={i} className="flex gap-2 border-2 border-border bg-card p-1.5 text-xs"><span className="font-mono font-bold">{i + 1}</span>{q}</li>
            ))}
          </ol>
        </div>
      )}
      {!!a.followUps?.length && (
        <div className="mt-3">
          <div className="mb-1 text-[10px] font-bold uppercase">Follow up with</div>
          <ul className="space-y-1">
            {a.followUps.map((f, i) => (
              <li key={i} className="text-xs">
                {f.studentId ? <StudentLink id={f.studentId} name={f.name ?? ""} /> : <b>{f.name}</b>}: {f.action}
              </li>
            ))}
          </ul>
        </div>
      )}
      {a.reminder && <div className="mt-3 border-2 border-border bg-primary px-2 py-1 text-xs font-bold text-primary-foreground">⏰ {a.reminder}</div>}
    </GenCard>
  );
}
