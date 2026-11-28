"use client";

import confetti from "canvas-confetti";
import { ChevronRight, Crown, Play, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { QUESTION_SECONDS } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { TILE, useQuiz } from "./use-quiz";

export function HostScreen({ code, publicUrl }: { code: string; publicUrl?: string }) {
  const [hostKey, setHostKey] = useState<string | null>(null);
  const [origin, setOrigin] = useState(publicUrl ?? "");
  useEffect(() => {
    setHostKey(sessionStorage.getItem(`quiz-host-${code}`));
    if (!publicUrl) setOrigin(window.location.origin);
  }, [code, publicUrl]);
  const { state, error } = useQuiz(code, { host: hostKey ?? undefined });
  const joinUrl = `${origin}/play/${code}`;
  const autoRevealed = useRef(-1);

  const control = (action: "start" | "reveal" | "next") =>
    fetch(`/api/quiz/${code}/control`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, hostKey }) });

  // Auto-reveal when time is up or everyone has answered
  useEffect(() => {
    if (!state || state.status !== "question" || autoRevealed.current === state.index) return;
    if (state.secondsLeft === 0 || (state.players.length > 0 && state.answered >= state.players.length)) {
      autoRevealed.current = state.index;
      control("reveal");
    }
  });

  useEffect(() => {
    if (state?.status !== "done") return;
    const end = Date.now() + 2500;
    const frame = () => {
      confetti({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0 }, colors: ["#0f9d58", "#ff3b1f", "#ffa000", "#000"] });
      confetti({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1 }, colors: ["#0f9d58", "#ff3b1f", "#ffa000", "#000"] });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  }, [state?.status]);

  if (error) return <Center><p className="text-2xl font-bold">{error}</p><Link href="/quiz" className="underline">Back</Link></Center>;
  if (!state) return <Center><p className="ai-shimmer text-2xl font-black">Loading quiz…</p></Center>;
  if (!hostKey) return <Center><p className="max-w-md text-center text-lg">This screen controls the quiz, so it only works in the browser that created it. <Link href="/quiz" className="underline">Create a quiz</Link>.</p></Center>;

  return (
    <div className="bg-dots flex min-h-dvh flex-col bg-background">
      <header className="flex items-center gap-4 border-b-2 border-border bg-sidebar px-6 py-3 text-sidebar-foreground">
        <Link href="/quiz" className="font-black">Tuition<span className="text-sidebar-primary">.ai</span> <span className="opacity-60">live</span></Link>
        <div className="min-w-0 flex-1 truncate text-center font-bold">{state.title} · <span className="opacity-70">{state.topic}</span></div>
        <div className="flex items-center gap-1.5 border-2 border-sidebar-border bg-sidebar-accent px-2 py-0.5 font-mono text-sm"><Users className="size-4" /> {state.players.length}</div>
        <div className="border-2 border-sidebar-border bg-sidebar-primary px-2 py-0.5 font-mono text-lg font-bold text-sidebar-primary-foreground">{code}</div>
      </header>

      <main className="flex flex-1 items-center justify-center p-8">
        <AnimatePresence mode="wait">
          {state.status === "lobby" && (
            <motion.div key="lobby" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid w-full max-w-6xl items-center gap-10 md:grid-cols-[auto_1fr]">
              <div className="brutal bg-white p-5 text-center">
                <QRCodeSVG value={joinUrl} size={300} level="M" />
                <div className="mt-3 font-mono text-sm text-black">{joinUrl.replace(/^https?:\/\//, "")}</div>
              </div>
              <div className="space-y-6">
                <div>
                  <div className="text-sm font-black uppercase tracking-widest text-muted-foreground">Scan to join</div>
                  <h1 className="text-6xl font-black leading-none tracking-tight">Code <span className="bg-accent px-2">{code}</span></h1>
                </div>
                <div className="flex min-h-32 flex-wrap content-start gap-2">
                  <AnimatePresence>
                    {state.players.map((p, i) => (
                      <motion.span key={p.id} initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 18 }} className={cn("border-2 border-border px-3 py-1.5 text-lg font-bold shadow-[var(--shadow-2xs)]", TILE[i % 4].cls)}>
                        {p.name}
                      </motion.span>
                    ))}
                  </AnimatePresence>
                  {!state.players.length && <p className="text-lg text-muted-foreground">Waiting for players…</p>}
                </div>
                <Button size="lg" className="h-14 px-8 text-lg" onClick={() => control("start")} disabled={!state.players.length}><Play /> Start · {state.total} questions</Button>
              </div>
            </motion.div>
          )}

          {(state.status === "question" || state.status === "reveal") && state.question && (
            <motion.div key={`q${state.index}`} initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} className="w-full max-w-6xl space-y-8">
              <div className="flex items-center gap-6">
                <div className="font-mono text-lg font-bold">Q{state.index + 1}/{state.total}</div>
                <h1 className="flex-1 text-5xl font-black leading-tight tracking-tight">{state.question.question}</h1>
                {state.status === "question" ? <Timer seconds={state.secondsLeft} /> : <div className="text-right font-mono text-lg font-bold">{state.answered}<br /><span className="text-xs">answers</span></div>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                {state.question.options.map((o, i) => {
                  const correct = state.status === "reveal" && i === state.question!.answer;
                  const dim = state.status === "reveal" && !correct;
                  const max = Math.max(1, ...state.counts);
                  return (
                    <motion.div key={i} animate={{ opacity: dim ? 0.35 : 1, scale: correct ? 1.03 : 1 }} className={cn("brutal relative flex min-h-28 items-center gap-4 overflow-hidden p-5", TILE[i].cls)}>
                      <span className="text-4xl">{TILE[i].shape}</span>
                      <span className="flex-1 text-3xl font-bold">{o}</span>
                      {state.status === "reveal" && <span className="font-mono text-3xl font-bold">{state.counts[i]}</span>}
                      {state.status === "reveal" && <motion.span className="absolute bottom-0 left-0 h-2 bg-foreground" initial={{ width: 0 }} animate={{ width: `${(state.counts[i] / max) * 100}%` }} />}
                      {correct && <span className="absolute -top-1 -right-1 border-2 border-border bg-background px-2 text-xl font-black text-foreground">✓</span>}
                    </motion.div>
                  );
                })}
              </div>
              {state.status === "question" && <div className="text-center font-mono text-xl">{state.answered} / {state.players.length} answered</div>}
              {state.status === "reveal" && (
                <div className="grid items-start gap-6 md:grid-cols-[1fr_360px]">
                  <p className="brutal bg-card p-4 text-xl"><b>Why:</b> {state.question.explanation}</p>
                  <div className="space-y-3">
                    <Leaderboard rows={state.leaderboard.slice(0, 5)} />
                    <Button size="lg" className="h-12 w-full text-lg" onClick={() => control("next")}>{state.index + 1 >= state.total ? "Final results" : "Next question"} <ChevronRight /></Button>
                  </div>
                </div>
              )}
              {state.status === "question" && (
                <div className="text-center"><Button variant="outline" onClick={() => control("reveal")}>Reveal now</Button></div>
              )}
            </motion.div>
          )}

          {state.status === "done" && (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-4xl text-center">
              <h1 className="mb-10 text-6xl font-black tracking-tight">🏆 Final results</h1>
              <div className="flex items-end justify-center gap-4">
                {[1, 0, 2].map((rank) => {
                  const p = state.leaderboard[rank];
                  if (!p) return <div key={rank} className="w-48" />;
                  const h = ["h-64", "h-48", "h-36"][rank];
                  return (
                    <motion.div key={rank} initial={{ y: 200, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 + (2 - rank) * 0.35, type: "spring", stiffness: 120 }} className="w-48">
                      {rank === 0 && <Crown className="mx-auto mb-1 size-10 text-accent" />}
                      <div className="mb-2 text-2xl font-black">{p.name}</div>
                      <div className={cn("brutal grid place-items-center text-5xl font-black", h, [TILE[2].cls, TILE[1].cls, TILE[0].cls][rank])}>
                        {rank + 1}
                        <div className="font-mono text-base">{p.score}</div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
              <div className="mx-auto mt-8 max-w-md"><Leaderboard rows={state.leaderboard.slice(3, 10)} offset={3} /></div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function Timer({ seconds }: { seconds: number }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid size-24 place-items-center">
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="var(--background)" stroke="var(--muted)" strokeWidth="7" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={seconds <= 5 ? "var(--secondary)" : "var(--primary)"} strokeWidth="7" strokeDasharray={c} strokeDashoffset={c * (1 - seconds / QUESTION_SECONDS)} style={{ transition: "stroke-dashoffset 1s linear" }} />
      </svg>
      <span className={cn("relative font-mono text-3xl font-bold", seconds <= 5 && "animate-pulse text-secondary")}>{seconds}</span>
    </div>
  );
}

function Leaderboard({ rows, offset = 0 }: { rows: { id: number; name: string; score: number }[]; offset?: number }) {
  if (!rows.length) return null;
  return (
    <div className="brutal bg-card">
      {rows.map((r, i) => (
        <motion.div layout key={r.id} className="flex items-center gap-3 border-b border-border/20 px-3 py-2 last:border-0">
          <span className="w-6 font-mono font-bold">{i + 1 + offset}</span>
          <span className="flex-1 truncate text-left font-bold">{r.name}</span>
          <span className="font-mono">{r.score}</span>
        </motion.div>
      ))}
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="bg-dots grid min-h-dvh place-items-center gap-3 bg-background p-6">{children}</div>;
}
