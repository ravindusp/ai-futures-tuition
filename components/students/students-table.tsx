"use client";

import { ArrowUpDown, Search, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { FlagBadge, gradeOf, pctText } from "@/components/gen/bits";
import { Input } from "@/components/ui/input";
import { useCopilot, askCopilot } from "@/lib/copilot-store";
import { cn } from "@/lib/utils";
import { lkr } from "@/lib/types";

export type Row = {
  id: number;
  name: string;
  level: string;
  school: string;
  classes: string;
  avgPct: number | null;
  attendancePct: number | null;
  feesDue: number;
  badges: string[];
  trend: number[];
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "at_risk", label: "⚠ At risk" },
  { key: "declining", label: "📉 Declining" },
  { key: "stopped_coming", label: "🚫 Stopped coming" },
  { key: "fees_due", label: "💰 Fees due" },
  { key: "top", label: "🏆 Top" },
];

type SortKey = "name" | "avgPct" | "attendancePct" | "feesDue";

export function StudentsTable({ rows, atRiskIds }: { rows: Row[]; atRiskIds: number[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const filter = params.get("filter") ?? "all";
  const [q, setQ] = useState(params.get("q") ?? "");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: filter === "top" ? "avgPct" : "name", dir: filter === "top" ? -1 : 1 });
  const highlighted = useCopilot((s) => s.highlighted);

  const visible = useMemo(() => {
    let r = rows;
    if (filter === "at_risk") r = r.filter((x) => atRiskIds.includes(x.id));
    else if (filter === "top") r = r.filter((x) => (x.avgPct ?? 0) >= 75);
    else if (filter !== "all") r = r.filter((x) => x.badges.includes(filter));
    const qq = q.trim().toLowerCase();
    if (qq) r = r.filter((x) => x.name.toLowerCase().includes(qq) || x.school.toLowerCase().includes(qq));
    return [...r].sort((a, b) => {
      const av = a[sort.key] ?? -1;
      const bv = b[sort.key] ?? -1;
      return (av < bv ? -1 : av > bv ? 1 : 0) * sort.dir;
    });
  }, [rows, filter, q, sort, atRiskIds]);

  const setFilter = (f: string) => {
    const p = new URLSearchParams(params);
    if (f === "all") p.delete("filter");
    else p.set("filter", f);
    router.replace(`${path}?${p}`, { scroll: false });
  };
  const head = (key: SortKey, label: string, cls = "") => (
    <button className={cn("inline-flex items-center gap-1 font-bold uppercase", cls)} onClick={() => setSort((s) => ({ key, dir: s.key === key ? (-s.dir as 1 | -1) : key === "name" ? 1 : -1 }))}>
      {label} <ArrowUpDown className="size-3 opacity-50" />
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn("border-2 border-border px-2.5 py-1 text-xs font-bold shadow-[var(--shadow-2xs)] transition-colors", filter === f.key ? "bg-foreground text-background" : "bg-background hover:bg-accent")}
          >
            {f.label}
          </button>
        ))}
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="absolute top-2 left-2 size-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name or school" className="pl-8" />
        </div>
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="font-mono">{visible.length} students</span>
        {filter !== "all" && (
          <button onClick={() => askCopilot(`Look at the students in the "${FILTERS.find((f) => f.key === filter)?.label}" list. What do they have in common and what should I do first?`)} className="inline-flex items-center gap-1 font-bold underline">
            <Sparkles className="size-3" /> Ask AI about this list
          </button>
        )}
      </div>

      <div className="brutal overflow-hidden bg-card">
        <div className="grid grid-cols-[1fr_70px_110px] gap-3 border-b-2 border-border bg-muted px-3 py-2 text-[11px] md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_90px_120px_100px_110px]">
          {head("name", "Student")}
          <span className="hidden font-bold uppercase md:block">Badges</span>
          {head("avgPct", "Avg")}
          <span className="hidden font-bold uppercase md:block">Trend</span>
          <span className="hidden md:block">{head("attendancePct", "Attend.")}</span>
          {head("feesDue", "Fees due", "justify-end")}
        </div>
        <motion.ul layout>
          <AnimatePresence initial={false}>
            {visible.map((r) => {
              const hi = highlighted.includes(r.id);
              return (
                <motion.li
                  key={r.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className={cn(
                    "relative grid grid-cols-[1fr_70px_110px] items-center gap-3 border-b border-border/15 px-3 py-2 text-sm transition-colors md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_90px_120px_100px_110px]",
                    hi && "z-10 bg-accent outline-2 outline-offset-[-2px] outline-border"
                  )}
                >
                  {hi && <motion.span layoutId={`hl-${r.id}`} className="absolute -left-1 top-0 h-full w-1.5 bg-secondary" />}
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="grid size-8 shrink-0 place-items-center border-2 border-border bg-primary font-mono text-xs font-bold text-primary-foreground">{gradeOf(r.avgPct)}</div>
                    <div className="min-w-0">
                      <Link href={`/students/${r.id}`} className="block truncate font-semibold hover:underline">{r.name}</Link>
                      <div className="truncate text-[11px] text-muted-foreground">{r.level} · {r.classes}</div>
                    </div>
                  </div>
                  <div className="hidden flex-wrap gap-1 md:flex">{r.badges.filter((b) => b !== "fees_due").map((b) => <FlagBadge key={b} flag={b} />)}</div>
                  <div className="font-mono font-bold">{pctText(r.avgPct)}</div>
                  <div className="hidden md:block"><TrendBars values={r.trend} /></div>
                  <div className="hidden font-mono md:block">{pctText(r.attendancePct)}</div>
                  <div className={cn("text-right font-mono text-xs", r.feesDue ? "font-bold text-secondary" : "text-muted-foreground")}>{r.feesDue ? lkr(r.feesDue) : "paid"}</div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      </div>
    </div>
  );
}

function TrendBars({ values }: { values: number[] }) {
  return (
    <div className="flex h-6 items-end gap-[2px]">
      {values.slice(-8).map((v, i, arr) => (
        <span key={i} className={cn("w-2 border border-border", i >= arr.length - 3 && v < 40 ? "bg-secondary" : "bg-primary")} style={{ height: `${Math.max(8, v)}%` }} />
      ))}
    </div>
  );
}
