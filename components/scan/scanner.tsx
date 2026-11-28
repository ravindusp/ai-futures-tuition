"use client";

import { Camera, Check, FileImage, Loader2, ScanLine, Upload, Wand2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { saveScan } from "@/app/(app)/scan/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Row = { name: string; present: boolean; score: number | null; unclear: boolean; studentId: number | null; matchedName: string | null; confidence: number; ambiguous?: boolean };
type Result = { kind: "attendance" | "marks"; title: string; date: string; topic: string; maxMarks: number; rows: Row[]; roster: { id: number; name: string }[] };

const SAMPLES = [
  { src: "/samples/marks-sheet.png", label: "Marks sheet", classId: 4 },
  { src: "/samples/attendance-sheet.png", label: "Attendance register", classId: 4 },
];

async function toDataUrl(file: Blob, maxSide = 1600): Promise<string> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.88);
}

export function Scanner({ classes }: { classes: { id: number; name: string }[] }) {
  const [classId, setClassId] = useState(4);
  const [image, setImage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const [ms, setMs] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);

  const run = async (dataUrl: string, cls = classId) => {
    setImage(dataUrl);
    setResult(null);
    setSaved(null);
    setBusy(true);
    const t0 = performance.now();
    try {
      const res = await fetch("/api/scan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ image: dataUrl, classId: cls }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Scan failed");
      setResult(data);
      setMs(performance.now() - t0);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (f?: File | null) => {
    if (f) run(await toDataUrl(f));
  };
  const useSample = async (s: (typeof SAMPLES)[number]) => {
    setClassId(s.classId);
    const blob = await fetch(s.src).then((r) => r.blob());
    run(await toDataUrl(blob), s.classId);
  };

  const update = (i: number, patch: Partial<Row>) => setResult((r) => (r ? { ...r, rows: r.rows.map((x, k) => (k === i ? { ...x, ...patch } : x)) } : r));

  const save = async () => {
    if (!result) return;
    setSaving(true);
    try {
      const r = await saveScan({ classId, kind: result.kind, date: result.date, title: result.title, topic: result.topic, maxMarks: result.maxMarks, rows: result.rows });
      setSaved(r.saved);
      toast.success(`Saved ${r.saved} ${result.kind === "marks" ? "marks" : "attendance records"}`, { description: `${classes.find((c) => c.id === classId)?.name} · ${r.date}` });
    } finally {
      setSaving(false);
    }
  };

  const matched = result?.rows.filter((r) => r.studentId).length ?? 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      {/* Left: input */}
      <div className="space-y-4">
        <div className="brutal space-y-3 bg-card p-4">
          <div className="text-xs font-black uppercase tracking-widest">1 · Class</div>
          <div className="flex flex-wrap gap-1.5">
            {classes.map((c) => (
              <button key={c.id} onClick={() => setClassId(c.id)} className={cn("border-2 border-border px-2 py-0.5 text-xs font-bold", classId === c.id ? "bg-foreground text-background" : "bg-background hover:bg-accent")}>
                {c.name.replace(/ 20\d\d$/, "")}
              </button>
            ))}
          </div>
          <div className="pt-1 text-xs font-black uppercase tracking-widest">2 · Photo</div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => camRef.current?.click()} disabled={busy}><Camera /> Take photo</Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={busy}><Upload /> Upload</Button>
          </div>
          <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <div className="text-[11px] text-muted-foreground">or try a sample:</div>
          <div className="grid grid-cols-2 gap-2">
            {SAMPLES.map((s) => (
              <button key={s.src} onClick={() => useSample(s)} disabled={busy} className="press group border-2 border-border bg-background p-1 text-left shadow-[var(--shadow-2xs)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} alt={s.label} className="h-24 w-full object-cover object-top" />
                <div className="flex items-center gap-1 px-1 pt-1 text-[11px] font-bold"><FileImage className="size-3" /> {s.label}</div>
              </button>
            ))}
          </div>
          <Link href="/scan/sample" target="_blank" className="block text-[11px] underline">Open the sheet to print it or photograph your screen →</Link>
        </div>

        {image && (
          <div className="brutal relative overflow-hidden bg-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="Scanned sheet" className="w-full" />
            {busy && (
              <>
                <motion.div className="absolute inset-x-0 h-1 bg-primary shadow-[0_0_24px_6px_var(--primary)]" initial={{ top: "0%" }} animate={{ top: ["0%", "100%", "0%"] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }} />
                <div className="absolute inset-0 bg-primary/10" />
                <div className="absolute bottom-2 left-2 flex items-center gap-1.5 border-2 border-border bg-background px-2 py-1 text-xs font-bold">
                  <Loader2 className="size-3.5 animate-spin" /> <span className="ai-shimmer">Reading handwriting…</span>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Right: result */}
      <div className="min-w-0">
        {!image && (
          <div className="brutal bg-dots grid h-full min-h-80 place-items-center bg-card p-10 text-center">
            <div>
              <div className="mx-auto mb-4 grid size-16 place-items-center border-2 border-border bg-accent shadow-[var(--shadow)]">
                <ScanLine className="size-8" />
              </div>
              <h3 className="text-2xl font-black">Paper → database in seconds</h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Snap a handwritten attendance register or marks sheet. The vision model reads it, matches every name to a real student, and you approve before anything is saved.</p>
            </div>
          </div>
        )}

        <AnimatePresence>
          {result && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="brutal bg-card">
              <div className="flex flex-wrap items-end gap-3 border-b-2 border-border bg-muted p-4">
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    Read in {(ms / 1000).toFixed(1)}s · {result.kind === "marks" ? "marks sheet" : "attendance register"} · {matched}/{result.rows.length} names matched
                  </div>
                  <Input value={result.title} onChange={(e) => setResult({ ...result, title: e.target.value })} className="mt-1 h-9 text-lg font-black" />
                </div>
                <div className="w-36">
                  <div className="text-[10px] font-bold uppercase">Date</div>
                  <Input value={result.date} onChange={(e) => setResult({ ...result, date: e.target.value })} className="font-mono" />
                </div>
                {result.kind === "marks" && (
                  <div className="w-20">
                    <div className="text-[10px] font-bold uppercase">Out of</div>
                    <Input type="number" value={result.maxMarks} onChange={(e) => setResult({ ...result, maxMarks: Number(e.target.value) })} className="font-mono" />
                  </div>
                )}
              </div>
              <div className="divide-y-2 divide-border/10">
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_90px] gap-3 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  <span>On paper</span>
                  <span>Matched student</span>
                  <span className="text-right">{result.kind === "marks" ? "Score" : "Present"}</span>
                </div>
                {result.rows.map((r, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className={cn("grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_90px] items-center gap-3 px-4 py-1.5", (!r.studentId || r.unclear) && "bg-accent/25")}>
                    <span className="truncate font-mono text-sm">{r.name}{r.unclear && <span title="Hard to read" className="ml-1 text-secondary">?</span>}</span>
                    <div className="flex items-center gap-2">
                      <select
                        value={r.studentId ?? ""}
                        onChange={(e) => update(i, { studentId: e.target.value ? Number(e.target.value) : null })}
                        className="h-8 min-w-0 flex-1 border-2 border-border bg-background px-1.5 text-sm font-semibold"
                      >
                        <option value="">{r.ambiguous ? "— which one? —" : "— not matched —"}</option>
                        {result.roster.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                      <span className={cn("w-9 shrink-0 text-right font-mono text-[10px]", r.confidence >= 75 ? "text-primary" : r.confidence >= 45 ? "text-accent-foreground" : "text-secondary")}>{r.confidence}%</span>
                    </div>
                    <div className="flex justify-end">
                      {result.kind === "marks" ? (
                        <Input type="number" value={r.score ?? ""} placeholder="ab" onChange={(e) => update(i, { score: e.target.value === "" ? null : Number(e.target.value) })} className={cn("h-8 w-20 text-right font-mono font-bold", r.score != null && result.maxMarks && r.score > result.maxMarks && "border-secondary")} />
                      ) : (
                        <button onClick={() => update(i, { present: !r.present })} className={cn("grid size-8 place-items-center border-2 border-border font-black", r.present ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
                          {r.present ? "✓" : "✗"}
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
              <div className="flex items-center justify-between gap-3 border-t-2 border-border p-4">
                <p className="text-xs text-muted-foreground"><Wand2 className="mr-1 inline size-3.5" />Highlighted rows need a quick check. Nothing is saved until you approve.</p>
                <Button onClick={save} disabled={saving || saved != null || matched === 0}>
                  {saved != null ? <><Check /> Saved {saved}</> : saving ? "Saving…" : `Approve & save ${matched}`}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
