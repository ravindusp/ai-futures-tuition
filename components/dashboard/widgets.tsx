"use client";

import { experimental_useObject as useObject } from "@ai-sdk/react";
import { ArrowDownRight, ArrowUpRight, RefreshCw, ShieldAlert, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { NumberTicker, SeverityPill } from "@/components/gen/bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { askCopilot } from "@/lib/copilot-store";
import { insightsSchema } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import type { Outlier } from "@/lib/types";

// ── KPI tile ─────────────────────────────────────────────────────────

export function Kpi({
  label,
  value,
  format,
  sub,
  delta,
  tone = "default",
  index = 0,
}: {
  label: string;
  value: number;
  format?: "pct" | "lkr" | "int";
  sub?: string;
  delta?: number;
  tone?: "default" | "primary" | "accent" | "secondary";
  index?: number;
}) {
  const fmt = (n: number) => (format === "pct" ? `${n.toFixed(1)}%` : format === "lkr" ? `Rs ${Math.round(n / 1000)}k` : Math.round(n).toLocaleString());
  const toneCls = {
    default: "bg-card",
    primary: "bg-primary text-primary-foreground",
    accent: "bg-accent text-accent-foreground",
    secondary: "bg-secondary text-secondary-foreground",
  }[tone];
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.07, type: "spring", stiffness: 300, damping: 26 }} className={cn("brutal p-4", toneCls)}>
      <div className="text-[11px] font-bold uppercase tracking-widest opacity-80">{label}</div>
      <div className="mt-1 font-mono text-4xl font-bold leading-none tracking-tight">
        <NumberTicker value={value} format={fmt} />
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-xs opacity-90">
        {delta != null && (
          <span className={cn("inline-flex items-center border-2 border-current px-1 font-mono font-bold")}>
            {delta >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
            {Math.abs(delta).toFixed(1)}
          </span>
        )}
        {sub}
      </div>
    </motion.div>
  );
}

// ── AI briefing ──────────────────────────────────────────────────────

const TONE = {
  good: { cls: "bg-primary text-primary-foreground", icon: "✓" },
  warning: { cls: "bg-accent text-accent-foreground", icon: "!" },
  danger: { cls: "bg-secondary text-secondary-foreground", icon: "▼" },
  security: { cls: "bg-chart-4 text-white", icon: "⛨" },
} as const;

export function AiBriefing() {
  const { object, submit, isLoading, error } = useObject({ api: "/api/insights", schema: insightsSchema });
  useEffect(() => {
    submit({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const items = object?.insights ?? [];

  return (
    <Card className="relative overflow-hidden">
      <CardHeader className="flex flex-row items-center gap-2">
        <div className="grid size-7 place-items-center border-2 border-border bg-accent">
          <Sparkles className="size-4" />
        </div>
        <CardTitle className="flex-1 text-lg">
          AI briefing {isLoading && <span className="ai-shimmer ml-1 text-sm font-semibold">thinking…</span>}
        </CardTitle>
        <Button size="sm" variant="outline" onClick={() => submit({ refresh: true })} disabled={isLoading}>
          <RefreshCw className={cn(isLoading && "animate-spin")} /> Refresh
        </Button>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        {error && <p className="text-sm text-destructive">Couldn&apos;t reach the model: {error.message}</p>}
        {!items.length && isLoading &&
          Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 animate-pulse border-2 border-dashed border-border bg-muted/50" />)}
        {items.map((it, i) => {
          const tone = TONE[(it?.tone as keyof typeof TONE) ?? "warning"] ?? TONE.warning;
          const href = it?.studentId ? `/students/${it.studentId}` : it?.classId ? `/classes/${it.classId}` : null;
          return (
            <motion.div key={i} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="group relative flex gap-3 border-2 border-border bg-card p-3 shadow-[var(--shadow-2xs)]">
              <div className={cn("grid size-8 shrink-0 place-items-center border-2 border-border font-black", tone.cls)}>{it?.tone === "security" ? <ShieldAlert className="size-4" /> : tone.icon}</div>
              <div className="min-w-0">
                <div className="font-bold leading-snug">{it?.title}</div>
                <p className="text-sm text-muted-foreground">{it?.body}</p>
                <div className="mt-1.5 flex gap-3 text-xs font-bold">
                  {href && <Link href={href} className="underline underline-offset-2">Open</Link>}
                  {it?.title && (
                    <button className="underline underline-offset-2" onClick={() => askCopilot(`Tell me more about this: "${it.title}. ${it.body}" What should I do?`)}>
                      Ask why →
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ── Charts ───────────────────────────────────────────────────────────

export function AttendanceChart({ data }: { data: { week: string; pct: number }[] }) {
  const config = { pct: { label: "Attendance %", color: "var(--chart-1)" } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="aspect-auto h-80 w-full">
      <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="att" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-pct)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--color-pct)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="week" tickLine={false} axisLine={false} tickFormatter={(w: string) => w.slice(5)} tick={{ fontSize: 11 }} />
        <YAxis domain={[60, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Area dataKey="pct" type="monotone" stroke="var(--color-pct)" strokeWidth={3} fill="url(#att)" dot={{ r: 4, fill: "var(--background)", strokeWidth: 2 }} />
      </AreaChart>
    </ChartContainer>
  );
}

const SHORT: Record<string, string> = { "A/L Combined Maths": "C.Maths", "A/L Physics": "Physics", "A/L Chemistry": "Chem", "O/L Maths": "OL Maths", "O/L English": "English" };

export function ClassMarksChart({ data }: { data: { name: string; avgPct: number; attendancePct: number }[] }) {
  const config = {
    avgPct: { label: "Avg mark %", color: "var(--chart-1)" },
    attendancePct: { label: "Attendance %", color: "var(--chart-3)" },
  } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <BarChart data={data.map((d) => ({ ...d, short: SHORT[d.name.replace(/ 20\d\d$/, "")] ?? d.name }))} margin={{ left: -20, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="short" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} interval={0} />
        <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="avgPct" fill="var(--color-avgPct)" stroke="var(--border)" strokeWidth={2} />
        <Bar dataKey="attendancePct" fill="var(--color-attendancePct)" stroke="var(--border)" strokeWidth={2} />
      </BarChart>
    </ChartContainer>
  );
}

export function FeeChart({ data }: { data: { month: string; collected: number; outstanding: number }[] }) {
  const config = {
    collected: { label: "Collected", color: "var(--chart-1)" },
    outstanding: { label: "Outstanding", color: "var(--chart-2)" },
  } satisfies ChartConfig;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <BarChart data={data.map((d) => ({ ...d, label: months[Number(d.month.slice(5)) - 1] }))} margin={{ left: 4, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
        <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} tickFormatter={(v: number) => `${v / 1000}k`} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Bar dataKey="collected" stackId="a" fill="var(--color-collected)" stroke="var(--border)" strokeWidth={2} />
        <Bar dataKey="outstanding" stackId="a" fill="var(--color-outstanding)" stroke="var(--border)" strokeWidth={2}>
          {data.map((d) => <Cell key={d.month} />)}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

// ── Needs attention ──────────────────────────────────────────────────

export function AttentionList({ items }: { items: Outlier[] }) {
  return (
    <ul className="divide-y-2 divide-border/10">
      {items.map((o, i) => (
        <motion.li key={o.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.05 }} className="flex items-center gap-3 py-2">
          <SeverityPill severity={o.severity} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">
              {o.studentId && o.kind !== "siblings" ? <Link className="hover:underline" href={`/students/${o.studentId}`}>{o.title}</Link> : o.classId ? <Link className="hover:underline" href={`/classes/${o.classId}`}>{o.title}</Link> : o.title}
            </div>
            <div className="truncate font-mono text-[11px] text-muted-foreground">{o.metric}</div>
          </div>
          <button onClick={() => askCopilot(`${o.title} (${o.metric}). Explain and suggest what I should do.`)} className="shrink-0 border-2 border-border bg-background px-1.5 py-0.5 text-[10px] font-bold uppercase shadow-[var(--shadow-2xs)] hover:bg-accent">
            Ask AI
          </button>
        </motion.li>
      ))}
    </ul>
  );
}
