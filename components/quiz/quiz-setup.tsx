"use client";

import { Loader2, Play, Sparkles, Trophy } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Quiz } from "@/lib/schemas";
import { cn } from "@/lib/utils";

type ClassInfo = { id: number; name: string; weakest: string | null; weakestPct: number | null };

export function QuizSetup({ classes, initialClass }: { classes: ClassInfo[]; initialClass: number }) {
  const router = useRouter();
  const [classId, setClassId] = useState(initialClass);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<{ code: string; hostKey: string; title: string; topic: string; questions: Quiz["questions"] } | null>(null);
  const cls = classes.find((c) => c.id === classId)!;

  const generate = async () => {
    setBusy(true);
    setMade(null);
    try {
      const r = await fetch("/api/quiz/create", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ classId }) }).then((x) => x.json());
      setMade(r);
      sessionStorage.setItem(`quiz-host-${r.code}`, r.hostKey);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <div className="brutal space-y-4 bg-card p-5">
        <div className="text-xs font-black uppercase tracking-widest">Pick a class</div>
        <div className="space-y-2">
          {classes.map((c) => (
            <button key={c.id} onClick={() => setClassId(c.id)} className={cn("flex w-full items-center justify-between border-2 border-border p-2.5 text-left shadow-[var(--shadow-2xs)]", classId === c.id ? "bg-foreground text-background" : "bg-background hover:bg-accent")}>
              <span className="font-bold">{c.name.replace(/ 20\d\d$/, "")}</span>
              {c.weakest && <span className="font-mono text-[11px] opacity-80">weakest: {c.weakest} {c.weakestPct != null && `(${Math.round(c.weakestPct)}%)`}</span>}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">The AI looks at the real marks, finds the topic this class is weakest on, and writes 5 questions on it.</p>
        <Button size="lg" className="w-full" onClick={generate} disabled={busy}>
          {busy ? <><Loader2 className="animate-spin" /> Writing questions on {cls.weakest}…</> : <><Sparkles /> Generate quiz</>}
        </Button>
      </div>

      <div className="min-w-0">
        {!made && !busy && (
          <div className="brutal bg-dots grid h-full min-h-80 place-items-center bg-card p-10 text-center">
            <div>
              <div className="mx-auto mb-4 grid size-16 place-items-center border-2 border-border bg-accent shadow-[var(--shadow)]"><Trophy className="size-8" /></div>
              <h3 className="text-2xl font-black">Live quiz on phones</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Everyone scans a QR code, answers on their phone, and watches the leaderboard on the big screen.</p>
            </div>
          </div>
        )}
        {busy && (
          <div className="brutal space-y-3 bg-card p-6">
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-14 animate-pulse border-2 border-dashed border-border bg-muted/60" style={{ animationDelay: `${i * 120}ms` }} />)}
          </div>
        )}
        {made && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="brutal bg-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-border bg-muted p-4">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Topic: {made.topic} · code {made.code}</div>
                <h3 className="text-2xl font-black">{made.title}</h3>
              </div>
              <Button size="lg" onClick={() => router.push(`/host/${made.code}`)}><Play /> Open the lobby</Button>
            </div>
            <ol className="divide-y-2 divide-border/10">
              {made.questions.map((q, i) => (
                <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="p-4">
                  <div className="font-bold"><span className="mr-2 font-mono">{i + 1}.</span>{q.question}</div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {q.options.map((o, k) => (
                      <div key={k} className={cn("border-2 border-border px-2 py-1 text-sm", k === q.answer ? "bg-primary font-bold text-primary-foreground" : "bg-background")}>{o}</div>
                    ))}
                  </div>
                </motion.li>
              ))}
            </ol>
          </motion.div>
        )}
      </div>
    </div>
  );
}
