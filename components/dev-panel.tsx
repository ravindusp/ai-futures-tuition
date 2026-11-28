"use client";

import { useEffect, useState } from "react";
import { useUsage } from "@/lib/dev-usage";
import { cn } from "@/lib/utils";

const fmt = (n: number) => n.toLocaleString();
const secs = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

/** Shows what your AI calls cost. Toggle with the ` key. */
export function DevPanel() {
  const entries = useUsage();
  const [open, setOpen] = useState(true);
  const last = entries[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "`" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t bg-zinc-950 text-zinc-100 font-mono text-xs shadow-2xl">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-1.5 text-left text-zinc-400 hover:text-zinc-100"
      >
        <span>🧪 AI dev panel {entries.length > 0 && `· ${entries.length} call${entries.length > 1 ? "s" : ""}`}</span>
        <span>{open ? "hide ▾" : "show ▴"} (`)</span>
      </button>
      {open && (
        <div className="px-4 pb-3">
          {!last ? (
            <p className="text-zinc-500">No AI calls yet. Click an AI button in the app and watch these numbers.</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-x-5 gap-y-1">
                <Stat label="⏱ total" value={secs(last.latencyMs)} />
                <Stat label="⚡ first token" value={secs(last.firstTokenMs)} />
                <Stat label="📥 input" value={fmt(last.inputTokens)} />
                <Stat label="💾 cached" value={fmt(last.cachedTokens)} highlight={last.cachedTokens > 0} />
                <Stat label="📤 output" value={fmt(last.outputTokens)} />
                <Stat label="🧠 thinking" value={fmt(last.reasoningTokens ?? 0)} highlight={(last.reasoningTokens ?? 0) > 0} />
                <Stat label="🔁 steps" value={String(last.steps)} highlight={last.steps > 1} />
                <Stat label="💰 cost" value={last.costUsd == null ? "—" : `$${last.costUsd.toFixed(5)}`} />
                <Stat label="🔌" value={`${last.provider} · ${last.model}`} />
              </div>
              {entries.length > 1 && (
                <div className="mt-2 max-h-24 overflow-y-auto border-t border-zinc-800 pt-1 text-zinc-500">
                  {entries.slice(1).map((e, i) => (
                    <div key={i} className="flex gap-4 whitespace-nowrap">
                      <span>{new Date(e.at).toLocaleTimeString()}</span>
                      <span>{e.route}</span>
                      <span>{secs(e.latencyMs)}</span>
                      <span>in {fmt(e.inputTokens)}</span>
                      <span>cached {fmt(e.cachedTokens)}</span>
                      <span>out {fmt(e.outputTokens)}</span>
                      <span>🧠 {fmt(e.reasoningTokens ?? 0)}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <span>
      <span className="text-zinc-500">{label} </span>
      <span className={cn(highlight && "text-emerald-400 font-semibold")}>{value}</span>
    </span>
  );
}
