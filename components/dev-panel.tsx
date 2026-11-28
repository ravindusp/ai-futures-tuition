"use client";

import { ChevronUp, Cpu } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Row = {
  id: number;
  route: string;
  model: string;
  latencyMs: number;
  firstTokenMs: number;
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  steps: number;
  costUsd: number;
  createdAt: string;
};

/** Live view of every AI call: speed, steps (tool calls), tokens and estimated cost. */
export function DevPanel() {
  const [rows, setRows] = useState<Row[]>([]);
  const [rate, setRate] = useState(300);
  const [open, setOpen] = useState(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let alive = true;
    let lastId = 0;
    const tick = async () => {
      try {
        const r = await fetch("/api/dev/usage", { cache: "no-store" }).then((x) => x.json());
        if (!alive) return;
        setRows(r.rows);
        setRate(r.usdToLkr);
        if (r.rows[0] && r.rows[0].id !== lastId) {
          if (lastId) {
            setFlash(true);
            setTimeout(() => setFlash(false), 900);
          }
          lastId = r.rows[0].id;
        }
      } catch {}
    };
    tick();
    const t = setInterval(tick, 2500);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const last = rows[0];
  const lkr = (usd: number) => `Rs ${(usd * rate).toFixed(usd * rate < 1 ? 3 : 2)}`;
  const total = rows.reduce((a, r) => a + r.costUsd, 0);

  return (
    <div className="print:hidden fixed bottom-5 left-1/2 z-40 hidden -translate-x-1/2 font-mono text-[11px] md:block">
      {open && (
        <div className="mb-2 w-[520px] border-2 border-border bg-background shadow-[var(--shadow)]">
          <div className="grid grid-cols-[1fr_52px_52px_40px_70px_70px] gap-2 border-b-2 border-border bg-muted px-2 py-1 font-bold uppercase">
            <span>route</span><span>1st tok</span><span>total</span><span>steps</span><span>tokens</span><span>cost*</span>
          </div>
          <div className="max-h-64 overflow-auto">
            {rows.map((r) => (
              <div key={r.id} className="grid grid-cols-[1fr_52px_52px_40px_70px_70px] gap-2 border-b border-border/20 px-2 py-1">
                <span className="truncate">{r.route}</span>
                <span>{(r.firstTokenMs / 1000).toFixed(1)}s</span>
                <span>{(r.latencyMs / 1000).toFixed(1)}s</span>
                <span className={cn(r.steps > 1 && "font-bold text-primary")}>{r.steps}</span>
                <span title={`in ${r.inputTokens} (cached ${r.cachedTokens}) · out ${r.outputTokens} (thinking ${r.reasoningTokens})`}>{r.inputTokens}/{r.outputTokens}</span>
                <span>{lkr(r.costUsd)}</span>
              </div>
            ))}
            {!rows.length && <div className="px-2 py-3 text-muted-foreground">No AI calls yet.</div>}
          </div>
          <div className="flex justify-between border-t-2 border-border px-2 py-1 text-muted-foreground">
            <span>{last?.model}</span>
            <span>*estimate · last {rows.length}: {lkr(total)}</span>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-9 items-center gap-2 border-2 border-border bg-background px-2 shadow-[var(--shadow-2xs)] transition-colors",
          flash && "bg-accent"
        )}
      >
        <Cpu className="size-3.5" />
        {last ? (
          <span>
            <b>{last.route}</b> · ⚡{(last.firstTokenMs / 1000).toFixed(1)}s · {last.steps} step{last.steps > 1 ? "s" : ""} · {last.inputTokens + last.outputTokens} tok · {lkr(last.costUsd)}
          </span>
        ) : (
          <span>AI dev panel</span>
        )}
        <ChevronUp className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
    </div>
  );
}
