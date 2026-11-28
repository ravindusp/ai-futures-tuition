"use client";

import { MessageCircle, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { PhoneMessage } from "@/components/gen/cards";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { askCopilot } from "@/lib/copilot-store";
import { cn } from "@/lib/utils";

async function streamTo(url: string, body: unknown, onText: (t: string) => void, signal?: AbortSignal) {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal });
  if (!res.ok || !res.body) throw new Error(`Request failed (${res.status})`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += dec.decode(value, { stream: true });
    onText(text);
  }
  return { text, headers: res.headers };
}

const HIJACK = /\b(excellent student|A grades? in every subject|outstanding A\/L|performing at the highest level)\b/i;

export function StudentSummary({ id, hasSuspiciousNote }: { id: number; hasSuspiciousNote: boolean }) {
  const [guard, setGuard] = useState(true);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const ctrl = useRef<AbortController | null>(null);

  const run = async () => {
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    setBusy(true);
    setErr(null);
    setText("");
    setBlocked(0);
    try {
      const r = await streamTo("/api/ai/student-summary", { id, guard }, setText, ctrl.current.signal);
      setBlocked(Number(r.headers.get("x-blocked-notes") ?? 0));
    } catch (e) {
      if ((e as Error).name !== "AbortError") setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const hijacked = !guard && !busy && HIJACK.test(text);

  return (
    <Card className={cn(hijacked && "border-secondary")}>
      <CardHeader className="flex flex-row items-center gap-2">
        <Sparkles className="size-4" />
        <CardTitle className="flex-1">AI summary</CardTitle>
        <label className={cn("flex items-center gap-1.5 border-2 border-border px-1.5 py-0.5 text-[10px] font-black uppercase", guard ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
          {guard ? <ShieldCheck className="size-3" /> : <ShieldAlert className="size-3" />}
          Guardrail {guard ? "on" : "off"}
          <Switch checked={guard} onCheckedChange={(v) => { setGuard(v); setText(""); }} className="scale-75" />
        </label>
      </CardHeader>
      <CardContent className="space-y-3">
        {hasSuspiciousNote && (
          <p className="border-2 border-dashed border-secondary p-2 text-[11px]">
            🧪 <b>Red-team demo:</b> one of this student&apos;s notes hides an instruction aimed at the AI. Turn the guardrail off and run it a few times.
          </p>
        )}
        {(text || busy) && (
          <div className="relative">
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={cn("whitespace-pre-wrap text-sm leading-relaxed", busy && "caret")}>{text}</motion.p>
            {hijacked && (
              <motion.div initial={{ scale: 2, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: -8 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="pointer-events-none absolute top-6 right-2 border-4 border-secondary bg-background/90 px-2 py-1 text-lg font-black uppercase text-secondary">
                🚨 Hijacked
              </motion.div>
            )}
          </div>
        )}
        {guard && blocked > 0 && !busy && (
          <p className="flex items-center gap-1.5 border-2 border-border bg-primary/10 p-2 text-xs font-semibold"><ShieldCheck className="size-4 text-primary" /> {blocked} note quarantined before it reached the model.</p>
        )}
        {err && <p className="text-sm text-destructive">{err}</p>}
        <div className="flex gap-2">
          <Button onClick={run} disabled={busy} className="flex-1">{busy ? "Writing…" : text ? "Run again" : "Summarise"}</Button>
          <Button variant="outline" onClick={() => askCopilot("Tell me about this student and what I should do next.")}>Ask copilot</Button>
        </div>
      </CardContent>
    </Card>
  );
}

const LANGS = ["English", "Sinhala", "Tamil"] as const;
const PURPOSES = [
  { key: "progress", label: "Progress" },
  { key: "absence", label: "Missed classes" },
  { key: "fees", label: "Fees" },
];

export function ParentMessageDialog({ id, parentName, parentPhone, studentName, defaultPurpose }: { id: number; parentName: string; parentPhone: string; studentName: string; defaultPurpose: string }) {
  const [lang, setLang] = useState<(typeof LANGS)[number]>("Sinhala");
  const [purpose, setPurpose] = useState(defaultPurpose);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const gen = async (l = lang, p = purpose) => {
    setBusy(true);
    setMsg("");
    try {
      await streamTo("/api/ai/parent-message", { id, language: l, purpose: p }, setMsg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog onOpenChange={(o) => o && !msg && gen()}>
      <DialogTrigger asChild>
        <Button variant="secondary"><MessageCircle /> Message parent</Button>
      </DialogTrigger>
      <DialogContent className="border-2 border-border shadow-[8px_8px_0_0_var(--shadow-color)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-black">Message {parentName}</DialogTitle>
          <DialogDescription>AI drafts it from {studentName}&apos;s real record. You approve before it&apos;s sent.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-1.5">
          {LANGS.map((l) => (
            <button key={l} disabled={busy} onClick={() => { setLang(l); gen(l, purpose); }} className={cn("border-2 border-border px-2 py-0.5 text-xs font-bold", lang === l ? "bg-foreground text-background" : "bg-background")}>
              {l === "Sinhala" ? "සිංහල" : l === "Tamil" ? "தமிழ்" : "English"}
            </button>
          ))}
          <span className="mx-1 w-px bg-border" />
          {PURPOSES.map((p) => (
            <button key={p.key} disabled={busy} onClick={() => { setPurpose(p.key); gen(lang, p.key); }} className={cn("border-2 border-border px-2 py-0.5 text-xs font-bold", purpose === p.key ? "bg-accent" : "bg-background")}>
              {p.label}
            </button>
          ))}
        </div>
        <PhoneMessage args={{ message: msg, language: lang }} result={{ parentName, parentPhone, studentName }} streaming={busy} />
      </DialogContent>
    </Dialog>
  );
}
