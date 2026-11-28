"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { TILE, useQuiz } from "./use-quiz";

export function Player({ code }: { code: string }) {
  const [player, setPlayer] = useState<{ id: number; name: string } | null>(null);
  const [name, setName] = useState("");
  const [joining, setJoining] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<number, number>>({});

  useEffect(() => {
    const saved = localStorage.getItem(`quiz-player-${code}`);
    if (saved) setPlayer(JSON.parse(saved));
  }, [code]);

  const { state, error } = useQuiz(code, { player: player?.id });

  const join = async () => {
    setJoining(true);
    setErr(null);
    const r = await fetch(`/api/quiz/${code}/join`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
    const d = await r.json();
    setJoining(false);
    if (!r.ok) return setErr(d.error);
    const p = { id: d.playerId, name: d.name };
    localStorage.setItem(`quiz-player-${code}`, JSON.stringify(p));
    setPlayer(p);
  };

  const choose = async (i: number) => {
    if (!state || !player || picked[state.index] != null) return;
    setPicked((p) => ({ ...p, [state.index]: i }));
    navigator.vibrate?.(30);
    await fetch(`/api/quiz/${code}/answer`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ playerId: player.id, choice: i }) });
  };

  const shell = (children: React.ReactNode, cls = "") => (
    <div className={cn("flex min-h-dvh flex-col bg-background", cls)}>
      <div className="flex items-center justify-between border-b-2 border-border bg-sidebar px-4 py-2.5 text-sidebar-foreground">
        <span className="font-black">Tuition<span className="text-sidebar-primary">.ai</span></span>
        {player && <span className="truncate font-bold">{player.name} · <span className="font-mono">{state?.me?.score ?? 0}</span></span>}
      </div>
      <div className="flex flex-1 flex-col p-4">{children}</div>
    </div>
  );

  if (error) return shell(<div className="m-auto text-center text-xl font-bold">{error}</div>);
  if (!player)
    return shell(
      <div className="m-auto w-full max-w-sm space-y-4">
        <div className="text-center">
          <div className="text-sm font-black uppercase tracking-widest text-muted-foreground">Joining quiz</div>
          <div className="font-mono text-5xl font-bold">{code}</div>
          {state && <div className="mt-1 font-bold">{state.title}</div>}
        </div>
        <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && join()} placeholder="Your name" maxLength={20} className="h-14 text-center text-xl font-bold" />
        {err && <p className="text-center text-sm text-destructive">{err}</p>}
        <Button size="lg" className="h-14 w-full text-lg" onClick={join} disabled={!name.trim() || joining}>{joining ? "Joining…" : "Join"}</Button>
      </div>,
      "bg-dots"
    );
  if (!state) return shell(<div className="ai-shimmer m-auto text-xl font-black">Connecting…</div>);

  if (state.status === "lobby")
    return shell(
      <div className="m-auto space-y-3 text-center">
        <motion.div animate={{ rotate: [0, -6, 6, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="text-6xl">🎉</motion.div>
        <div className="text-2xl font-black">You&apos;re in, {player.name}!</div>
        <p className="text-muted-foreground">Look at the big screen. {state.players.length} players so far.</p>
      </div>,
      "bg-dots"
    );

  if (state.status === "question") {
    const mine = picked[state.index] ?? (state.me?.answered ? -1 : null);
    if (mine != null)
      return shell(
        <div className="m-auto space-y-3 text-center">
          {mine >= 0 && <div className={cn("brutal mx-auto grid size-24 place-items-center text-5xl", TILE[mine].cls)}>{TILE[mine].shape}</div>}
          <div className="text-2xl font-black">Locked in ⏳</div>
          <p className="font-mono text-muted-foreground">{state.secondsLeft}s left</p>
        </div>
      );
    return shell(
      <div className="flex flex-1 flex-col gap-3">
        <div className="flex items-center justify-between font-mono text-sm"><span>Q{state.index + 1}/{state.total}</span><span className={cn("font-bold", state.secondsLeft <= 5 && "text-secondary")}>{state.secondsLeft}s</span></div>
        <div className="text-lg font-bold leading-snug">{state.question?.question}</div>
        <div className="grid flex-1 grid-cols-1 gap-3">
          {state.question?.options.map((o, i) => (
            <button key={i} onClick={() => choose(i)} className={cn("brutal press flex items-center gap-3 p-4 text-left text-lg font-bold", TILE[i].cls)}>
              <span className="text-3xl">{TILE[i].shape}</span>
              <span>{o}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (state.status === "reveal") {
    const ok = state.me?.correct;
    return shell(
      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="m-auto space-y-3 text-center">
        <div className="text-7xl">{ok ? "✅" : "❌"}</div>
        <div className="text-3xl font-black">{ok ? `+${state.me?.points}` : state.me?.answered ? "Not quite" : "Too slow!"}</div>
        <p className="text-muted-foreground">Answer: <b className="text-foreground">{state.question?.options[state.question.answer ?? 0]}</b></p>
        <p className="font-mono">You&apos;re #{state.me?.rank} · {state.me?.score} pts</p>
      </motion.div>,
      ok ? "bg-primary/15" : "bg-secondary/15"
    );
  }

  return shell(
    <div className="m-auto space-y-3 text-center">
      <div className="text-7xl">{state.me?.rank === 1 ? "🏆" : state.me && state.me.rank <= 3 ? "🥈" : "🎓"}</div>
      <div className="text-3xl font-black">You finished #{state.me?.rank}</div>
      <p className="font-mono text-xl">{state.me?.score} points</p>
      <p className="text-muted-foreground">Built live with AI at AI Futures.</p>
    </div>
  );
}
