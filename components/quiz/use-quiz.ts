"use client";

import { useEffect, useState } from "react";
import type { QuizState } from "@/lib/quiz";

/** Polls the quiz state every second (simple and robust for a room of ~30 phones). */
export function useQuiz(code: string, params: Record<string, string | number | undefined> = {}) {
  const [state, setState] = useState<QuizState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== "").map(([k, v]) => [k, String(v)])).toString();
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const r = await fetch(`/api/quiz/${code}?${qs}`, { cache: "no-store" });
        const d = await r.json();
        if (!alive) return;
        if (!r.ok) setError(d.error ?? "Quiz not found");
        else {
          setError(null);
          setState(d);
        }
      } catch {}
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [code, qs]);
  return { state, error };
}

export const TILE = [
  { cls: "bg-secondary text-secondary-foreground", shape: "▲" },
  { cls: "bg-chart-5 text-foreground", shape: "◆" },
  { cls: "bg-accent text-accent-foreground", shape: "●" },
  { cls: "bg-primary text-primary-foreground", shape: "■" },
];
