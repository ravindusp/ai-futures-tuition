"use client";

import { animate, motion, useInView, useMotionValue, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Small reusable pieces for generative UI. */

export const BADGE_STYLE: Record<string, { label: string; className: string }> = {
  declining: { label: "📉 Declining", className: "bg-secondary text-secondary-foreground" },
  stopped_coming: { label: "🚫 Stopped coming", className: "bg-foreground text-background" },
  fees_due: { label: "💰 Fees due", className: "bg-accent text-accent-foreground" },
  suspicious_note: { label: "🛡 Injection", className: "bg-chart-4 text-white" },
  sibling: { label: "👨‍👩‍👧 Sibling", className: "bg-chart-5 text-foreground" },
};

export function FlagBadge({ flag, className }: { flag: string; className?: string }) {
  const s = BADGE_STYLE[flag];
  if (!s) return null;
  return (
    <span className={cn("inline-flex h-5 items-center border-2 border-border px-1.5 text-[10px] font-bold uppercase tracking-wide whitespace-nowrap", s.className, className)}>
      {s.label}
    </span>
  );
}

export const SEVERITY_STYLE = {
  high: "bg-secondary text-secondary-foreground",
  medium: "bg-accent text-accent-foreground",
  low: "bg-muted text-foreground",
} as const;

export function SeverityPill({ severity }: { severity: keyof typeof SEVERITY_STYLE }) {
  return <span className={cn("border-2 border-border px-1.5 text-[10px] font-black uppercase", SEVERITY_STYLE[severity])}>{severity}</span>;
}

/** Inline SVG sparkline. Values are 0–100 unless max is given. */
export function Sparkline({ values, max = 100, className, stroke = "var(--primary)", bars = false }: { values: number[]; max?: number; className?: string; stroke?: string; bars?: boolean }) {
  if (!values.length) return null;
  const w = 100;
  const h = 28;
  if (bars) {
    const bw = w / values.length;
    return (
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={cn("h-7 w-full", className)}>
        {values.map((v, i) => (
          <rect key={i} x={i * bw + 0.5} y={v ? 4 : h - 4} width={Math.max(bw - 1, 1)} height={v ? h - 4 : 4} fill={v ? "var(--primary)" : "var(--secondary)"} />
        ))}
      </svg>
    );
  }
  const step = values.length > 1 ? w / (values.length - 1) : 0;
  const pts = values.map((v, i) => `${i * step},${h - 2 - (Math.min(v, max) / max) * (h - 4)}`).join(" ");
  const last = values.at(-1)!;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={cn("h-7 w-full overflow-visible", className)}>
      <polyline points={pts} fill="none" stroke={stroke} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      <circle cx={(values.length - 1) * step} cy={h - 2 - (Math.min(last, max) / max) * (h - 4)} r={2.5} fill={stroke} />
    </svg>
  );
}

export function StudentLink({ id, name, className }: { id: number; name: string; className?: string }) {
  return (
    <Link href={`/students/${id}`} className={cn("font-semibold underline-offset-2 hover:underline", className)}>
      {name}
    </Link>
  );
}

/** Counts up to `value` when it scrolls into view. */
export function NumberTicker({ value, format = (n) => Math.round(n).toLocaleString(), className }: { value: number; format?: (n: number) => string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    if (!inView) return;
    const c = animate(mv, value, { duration: 1.2, ease: [0.16, 1, 0.3, 1] });
    return () => c.stop();
  }, [inView, value, mv]);
  return <motion.span ref={ref} className={cn("tabular-nums", className)}>{text}</motion.span>;
}

/** Card shell used inside chat messages. */
export function GenCard({ title, icon, children, className, action }: { title: React.ReactNode; icon?: React.ReactNode; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      className={cn("my-2 w-full border-2 border-border bg-card text-card-foreground shadow-[var(--shadow-xs)]", className)}
    >
      <div className="flex items-center gap-2 border-b-2 border-border bg-muted px-3 py-1.5">
        {icon}
        <div className="min-w-0 flex-1 truncate text-xs font-bold uppercase tracking-wider">{title}</div>
        {action}
      </div>
      <div className="p-3">{children}</div>
    </motion.div>
  );
}

export function GenLoading({ label }: { label: string }) {
  return (
    <div className="my-2 flex items-center gap-2 border-2 border-dashed border-border px-3 py-2 text-xs">
      <span className="size-2 animate-ping bg-primary" />
      <span className="ai-shimmer font-semibold">{label}</span>
    </div>
  );
}

export const pctText = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? "—" : `${Math.round(n)}%`);

export function gradeOf(p: number | null | undefined) {
  if (p == null) return "—";
  if (p >= 75) return "A";
  if (p >= 65) return "B";
  if (p >= 55) return "C";
  if (p >= 40) return "S";
  return "F";
}
