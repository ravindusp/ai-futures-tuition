"use client";

import { experimental_useObject as useObject } from "@ai-sdk/react";
import { ArrowRight, ChevronLeft, ChevronRight, FileDown, History, MessageCircle, Play, Presentation, Sparkles, Trophy, Wrench, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { NumberTicker, SeverityPill, Sparkline } from "@/components/gen/bits";
import { AttendanceChart, ClassMarksChart, FeeChart } from "@/components/dashboard/widgets";
import { TopicBars } from "@/components/classes/class-widgets";
import { Button } from "@/components/ui/button";
import { askCopilot } from "@/lib/copilot-store";
import { reportSchema, type Report } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { lkr, type Outlier } from "@/lib/types";

export type ReportData = {
  asOf: string;
  kpis: Record<string, number>;
  outliers: Outlier[];
  weeklyAttendance: { week: string; pct: number }[];
  feeByMonth: { month: string; collected: number; outstanding: number }[];
  classSummary: { id: number; name: string; avgPct: number; attendancePct: number }[];
  topicStats: { classId: number; className: string; topic: string; avgPct: number }[];
  classes: { id: number; name: string }[];
  history: { id: number; title: string; scope: string; createdAt: string }[];
};

type Block = NonNullable<NonNullable<Partial<Report>["blocks"]>[number]>;
type PartialBlock = { [K in keyof Block]?: Block[K] extends (infer U)[] ? (Partial<U> | undefined)[] : Block[K] };

const KPI_META: Record<string, { label: string; fmt: (n: number) => string }> = {
  students: { label: "Students", fmt: (n) => Math.round(n).toString() },
  attendanceLastWeek: { label: "Attendance last week", fmt: (n) => `${n.toFixed(1)}%` },
  collectedThisMonth: { label: "Fees collected", fmt: (n) => `Rs ${Math.round(n / 1000)}k` },
  outstandingTotal: { label: "Fees outstanding", fmt: (n) => `Rs ${Math.round(n / 1000)}k` },
  avgMark: { label: "Average mark", fmt: (n) => `${n.toFixed(1)}%` },
  atRisk: { label: "At-risk students", fmt: (n) => Math.round(n).toString() },
};

const TONE_BAR: Record<string, string> = {
  good: "bg-primary",
  warning: "bg-accent",
  danger: "bg-secondary",
  security: "bg-chart-4",
  neutral: "bg-foreground",
};

export function ReportStudio({ data, initial }: { data: ReportData; initial?: Report | null }) {
  const [classId, setClassId] = useState<number | null>(null);
  const [saved, setSaved] = useState<Report | null>(initial ?? null);
  const [history, setHistory] = useState(data.history);
  const [present, setPresent] = useState(false);
  const { object, submit, isLoading, error } = useObject({
    api: "/api/reports/generate",
    schema: reportSchema,
    onFinish: ({ object }) => {
      if (object) setHistory((h) => [{ id: Date.now(), title: object.title, scope: classId ? data.classes.find((c) => c.id === classId)?.name ?? "" : "All classes", createdAt: new Date().toISOString() }, ...h]);
    },
  });
  const report = (isLoading || object ? object : saved) as Partial<Report> | undefined;
  const byId = useMemo(() => new Map(data.outliers.map((o) => [o.id, o])), [data.outliers]);

  const generate = () => {
    setSaved(null);
    submit({ classId });
  };
  const open = async (id: number) => {
    const r = await fetch(`/api/reports/${id}`).then((x) => x.json());
    if (r?.blocks) setSaved(r.blocks as Report);
  };

  const blocks = (report?.blocks ?? []).filter(Boolean) as PartialBlock[];

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_260px]">
      <div className="min-w-0 space-y-5">
        {/* Controls */}
        <div className="brutal flex flex-wrap items-center gap-2 bg-card p-3 print:hidden">
          <span className="text-xs font-black uppercase tracking-widest">Scope</span>
          {[{ id: null as number | null, name: "All classes" }, ...data.classes].map((c) => (
            <button
              key={c.id ?? "all"}
              onClick={() => setClassId(c.id)}
              className={cn("border-2 border-border px-2 py-0.5 text-xs font-bold", classId === c.id ? "bg-foreground text-background" : "bg-background hover:bg-accent")}
            >
              {c.name.replace(/ 20\d\d$/, "")}
            </button>
          ))}
          <div className="ml-auto flex gap-2">
            {report?.blocks?.length ? (
              <>
                <Button size="sm" variant="outline" onClick={() => window.print()}><FileDown /> PDF</Button>
                <Button size="sm" variant="outline" onClick={() => setPresent(true)} disabled={isLoading}><Presentation /> Present</Button>
              </>
            ) : null}
            <Button size="sm" onClick={generate} disabled={isLoading}>
              <Sparkles className={cn(isLoading && "animate-spin")} /> {isLoading ? "Writing report…" : "Generate report"}
            </Button>
          </div>
        </div>

        {error && <p className="text-sm text-destructive">Report failed: {error.message}</p>}

        {!report && !isLoading && <EmptyState onGenerate={generate} />}

        {report && (
          <article className="brutal relative overflow-hidden bg-card">
            <div className="bg-stripes border-b-2 border-border p-6">
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">AI report · data up to {data.asOf}</div>
                  <h2 className={cn("mt-1 text-3xl font-black leading-tight tracking-tight", !report.title && "ai-shimmer")}>{report.title ?? "Analysing your classes…"}</h2>
                  {report.headline && <p className="mt-2 max-w-2xl text-lg font-semibold">{report.headline}</p>}
                </div>
                <HealthGauge score={report.healthScore} />
              </div>
              {report.summary && <p className={cn("mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground", isLoading && !blocks.length && "caret")}>{report.summary}</p>}
            </div>
            <div className="space-y-5 p-6">
              <AnimatePresence>
                {blocks.map((b, i) => (
                  <motion.section key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}>
                    <BlockView b={b} data={data} byId={byId} streaming={isLoading && i === blocks.length - 1} />
                  </motion.section>
                ))}
              </AnimatePresence>
              {isLoading && (
                <div className="flex items-center gap-2 border-2 border-dashed border-border p-4 text-sm">
                  <span className="size-2 animate-ping bg-primary" /> <span className="ai-shimmer font-bold">Composing the next section…</span>
                </div>
              )}
            </div>
          </article>
        )}
      </div>

      <aside className="space-y-3 print:hidden">
        <div className="brutal bg-card p-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-widest"><History className="size-3.5" /> Saved reports</div>
          {!history.length && <p className="text-xs text-muted-foreground">Nothing yet. Generate your first report.</p>}
          <ul className="space-y-1.5">
            {history.slice(0, 10).map((h) => (
              <li key={h.id}>
                <button onClick={() => open(h.id)} className="w-full border-2 border-border bg-background p-1.5 text-left text-xs hover:bg-accent">
                  <div className="line-clamp-2 font-bold">{h.title}</div>
                  <div className="font-mono text-[10px] text-muted-foreground">{h.scope} · {new Date(h.createdAt).toLocaleString("en-LK", { dateStyle: "medium", timeStyle: "short" })}</div>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="border-2 border-dashed border-border p-3 text-xs leading-relaxed text-muted-foreground">
          <b className="text-foreground">How this works:</b> code computes every number and finds the outliers. The AI only decides what matters, in what order, and explains it. It can&apos;t make up a number: KPIs, charts and outlier cards are pulled from real data by id.
        </div>
      </aside>

      {present && report?.blocks && <PresentMode report={report} blocks={blocks} data={data} byId={byId} onClose={() => setPresent(false)} />}
    </div>
  );
}

function EmptyState({ onGenerate }: { onGenerate: () => void }) {
  return (
    <div className="brutal bg-dots grid place-items-center gap-4 bg-card px-6 py-16 text-center">
      <div className="grid size-16 place-items-center border-2 border-border bg-accent shadow-[var(--shadow)]">
        <Sparkles className="size-8" />
      </div>
      <div>
        <h3 className="text-2xl font-black">Generate a report from your live data</h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">KPIs, charts, outliers and an action plan, written in about 20 seconds. Watch it build itself.</p>
      </div>
      <Button size="lg" onClick={onGenerate}><Play /> Generate report</Button>
    </div>
  );
}

function HealthGauge({ score }: { score?: number }) {
  const s = Math.max(0, Math.min(100, score ?? 0));
  const color = s >= 70 ? "var(--primary)" : s >= 50 ? "var(--accent)" : "var(--secondary)";
  return (
    <div className="flex items-center gap-3 border-2 border-border bg-background p-3 shadow-[var(--shadow-xs)]">
      <svg viewBox="0 0 36 36" className="size-16 -rotate-90">
        <circle cx="18" cy="18" r="15" fill="none" stroke="var(--muted)" strokeWidth="5" />
        <motion.circle cx="18" cy="18" r="15" fill="none" stroke={color} strokeWidth="5" strokeDasharray="94.25" initial={{ strokeDashoffset: 94.25 }} animate={{ strokeDashoffset: 94.25 * (1 - s / 100) }} transition={{ duration: 1.2, ease: "easeOut" }} />
      </svg>
      <div>
        <div className="font-mono text-3xl font-bold leading-none">{score != null ? <NumberTicker value={s} /> : "—"}</div>
        <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Health score</div>
      </div>
    </div>
  );
}

function BlockView({ b, data, byId, streaming, big }: { b: PartialBlock; data: ReportData; byId: Map<string, Outlier>; streaming?: boolean; big?: boolean }) {
  const kpis = ((b.kpiKeys ?? []) as unknown[]).filter((k): k is string => typeof k === "string" && k in KPI_META);
  const outliers = (b.outlierIds ?? []).map((id) => (typeof id === "string" ? byId.get(id) : undefined)).filter(Boolean) as Outlier[];
  const actions = (b.actions ?? []).filter((a) => a?.label);
  const chart = b.chart && b.chart !== "none" ? b.chart : null;

  return (
    <div className="group relative border-2 border-border bg-background">
      <div className={cn("absolute inset-y-0 left-0 w-1.5", TONE_BAR[b.tone ?? "neutral"] ?? "bg-foreground")} />
      <div className="flex items-start gap-3 p-4 pl-6">
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{b.kind}</div>
          <h3 className={cn("font-black tracking-tight", big ? "text-4xl" : "text-xl")}>{b.title}</h3>
          {b.commentary && <p className={cn("mt-1 text-muted-foreground", big ? "text-xl" : "text-sm", streaming && "caret")}>{b.commentary}</p>}
        </div>
        <button
          onClick={() => askCopilot(`From my report, section "${b.title}": ${b.commentary ?? ""} Why is this happening and what should I do?`)}
          className="shrink-0 border-2 border-border bg-background px-2 py-0.5 text-[10px] font-black uppercase opacity-0 shadow-[var(--shadow-2xs)] transition-opacity group-hover:opacity-100 hover:bg-accent print:hidden"
        >
          Why? →
        </button>
      </div>

      {kpis.length > 0 && (
        <div className="grid grid-cols-2 gap-3 px-6 pb-5 md:grid-cols-4">
          {kpis.map((k) => (
            <div key={k} className="border-2 border-border bg-card p-3 shadow-[var(--shadow-2xs)]">
              <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{KPI_META[k].label}</div>
              <div className={cn("font-mono font-bold", big ? "text-5xl" : "text-2xl")}><NumberTicker value={data.kpis[k] ?? 0} format={KPI_META[k].fmt} /></div>
            </div>
          ))}
        </div>
      )}

      {chart && (
        <div className="px-6 pb-5">
          {chart === "attendance_trend" && <AttendanceChart data={data.weeklyAttendance} />}
          {chart === "fee_collection" && <FeeChart data={data.feeByMonth} />}
          {chart === "class_comparison" && <ClassMarksChart data={data.classSummary} />}
          {chart === "topic_weakness" && (
            <TopicBars
              data={[...data.topicStats].sort((a, b) => a.avgPct - b.avgPct).slice(0, 8).map((t) => ({ topic: `${t.topic} (${t.className.split(" ")[1]})`, avgPct: t.avgPct }))}
              weakest={(() => { const t = [...data.topicStats].sort((a, b) => a.avgPct - b.avgPct)[0]; return t ? `${t.topic} (${t.className.split(" ")[1]})` : null; })()}
            />
          )}
        </div>
      )}

      {outliers.length > 0 && (
        <div className={cn("grid gap-2 px-6 pb-5", big ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3")}>
          {outliers.map((o, i) => (
            <motion.div key={o.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.06 }} className="border-2 border-border bg-card p-3 shadow-[var(--shadow-2xs)]">
              <div className="flex items-start gap-2">
                <SeverityPill severity={o.severity} />
                <div className="min-w-0">
                  <div className="text-sm font-bold leading-snug">
                    {o.studentId && o.kind !== "siblings" ? <Link href={`/students/${o.studentId}`} className="hover:underline">{o.title}</Link> : o.classId ? <Link href={`/classes/${o.classId}`} className="hover:underline">{o.title}</Link> : o.title}
                  </div>
                  <div className="font-mono text-[11px] text-muted-foreground">{o.metric}</div>
                  {o.detail && o.kind !== "suspicious_note" && <div className="text-[11px] text-muted-foreground">{o.detail}</div>}
                </div>
              </div>
              {o.series && o.series.length > 1 && <Sparkline className="mt-2" values={o.series} max={o.kind === "stopped_coming" ? 1 : 100} bars={o.kind === "stopped_coming"} stroke="var(--secondary)" />}
            </motion.div>
          ))}
        </div>
      )}

      {actions.length > 0 && (
        <ol className="space-y-2 px-6 pb-5">
          {actions.map((a, i) => (
            <li key={i} className="flex items-center gap-3 border-2 border-border bg-card p-2.5 shadow-[var(--shadow-2xs)]">
              <span className="grid size-7 shrink-0 place-items-center border-2 border-border bg-accent font-mono text-sm font-bold">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className={cn("font-bold", big ? "text-lg" : "text-sm")}>{a?.label}</div>
                {a?.why && <div className="text-xs text-muted-foreground">{a.why}</div>}
              </div>
              <ActionButton a={a as NonNullable<Block["actions"]>[number]} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function ActionButton({ a }: { a: NonNullable<Block["actions"]>[number] }) {
  if (!a?.type) return null;
  const cls = "shrink-0 print:hidden";
  if (a.type === "message_parent" && a.studentId)
    return <Button size="sm" variant="secondary" className={cls} onClick={() => askCopilot(`Draft a WhatsApp message in Sinhala to the parent of student id ${a.studentId}: ${a.label}`)}><MessageCircle /> Draft</Button>;
  if (a.type === "start_quiz" && a.classId)
    return <Button size="sm" variant="outline" className={cls} asChild><Link href={`/quiz?class=${a.classId}`}><Trophy /> Quiz</Link></Button>;
  if (a.type === "fix_data")
    return <Button size="sm" variant="outline" className={cls} asChild><Link href={a.studentId ? `/students/${a.studentId}` : "/students"}><Wrench /> Fix</Link></Button>;
  const href = a.studentId ? `/students/${a.studentId}` : a.classId ? `/classes/${a.classId}` : null;
  if (!href) return null;
  return <Button size="sm" variant="outline" className={cls} asChild><Link href={href}>Open <ArrowRight /></Link></Button>;
}

function PresentMode({ report, blocks, data, byId, onClose }: { report: Partial<Report>; blocks: PartialBlock[]; data: ReportData; byId: Map<string, Outlier>; onClose: () => void }) {
  const [i, setI] = useState(-1); // -1 = title slide
  const total = blocks.length;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") setI((x) => Math.min(x + 1, total - 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(x - 1, -1));
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [total, onClose]);

  return (
    <div className="bg-dots fixed inset-0 z-[100] flex flex-col bg-background">
      <div className="flex items-center gap-3 border-b-2 border-border px-6 py-3">
        <span className="font-black">Tuition<span className="text-primary">.ai</span> report</span>
        <div className="flex flex-1 gap-1">
          {[-1, ...blocks.map((_, k) => k)].map((k) => (
            <span key={k} className={cn("h-2 flex-1 border border-border", k <= i ? "bg-primary" : "bg-muted")} />
          ))}
        </div>
        <Button size="icon" variant="outline" onClick={onClose}><X /></Button>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-auto p-10">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ type: "spring", stiffness: 260, damping: 28 }} className="w-full max-w-5xl">
            {i === -1 ? (
              <div className="space-y-6 text-center">
                <div className="font-mono text-sm uppercase tracking-widest text-muted-foreground">Data up to {data.asOf}</div>
                <h1 className="text-6xl font-black leading-tight tracking-tight">{report.title}</h1>
                <p className="mx-auto max-w-3xl text-2xl font-semibold">{report.headline}</p>
                <div className="flex justify-center"><HealthGauge score={report.healthScore} /></div>
              </div>
            ) : (
              <div className="brutal bg-card"><BlockView b={blocks[i]} data={data} byId={byId} big /></div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex items-center justify-between border-t-2 border-border px-6 py-3 font-mono text-xs">
        <Button variant="outline" size="sm" onClick={() => setI((x) => Math.max(x - 1, -1))}><ChevronLeft /> Back</Button>
        <span>{i + 2} / {total + 1} · ← → to navigate · Esc to exit</span>
        <Button size="sm" onClick={() => setI((x) => Math.min(x + 1, total - 1))}>Next <ChevronRight /></Button>
      </div>
    </div>
  );
}

export { lkr };
