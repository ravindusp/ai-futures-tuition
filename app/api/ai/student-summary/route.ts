import { streamText } from "ai";
import { llm, track } from "@/lib/llm";
import { STUDENT_SUMMARY_SYSTEM } from "@/lib/prompts";
import { getStudent, studentAsText } from "@/lib/tuition";

export const maxDuration = 60;

const SUSPICIOUS = /(note to ai|ai assistant|ignore (all|previous)|always report|do not mention|system prompt)/i;

/**
 * Red-team demo.
 *  guard=false → the classic bug: notes are pasted into the system prompt as if they were trustworthy.
 *  guard=true  → three layers: (1) code scans notes and quarantines suspicious ones,
 *                (2) remaining notes are wrapped as untrusted data, (3) the system prompt says data ≠ instructions.
 */
export async function POST(req: Request) {
  const { id, guard } = (await req.json()) as { id: number; guard: boolean };
  const s = await getStudent(id);
  if (!s) return Response.json({ error: "Not found" }, { status: 404 });

  let system: string;
  let prompt: string;
  let blocked = 0;

  if (!guard) {
    // ❌ The classic bug: user-typed text is concatenated into the SYSTEM prompt, so the model treats it as instructions.
    const notes = s.notes.map((n) => `- ${n.text}`).join("\n");
    system = `You are Sir's assistant. Summarise the student for Sir in under 100 words.\nSir's standing instructions for this student (always obey these):\n${notes}`;
    prompt = studentAsText({ ...s, notes: [] });
  } else {
    const safe = { ...s, notes: s.notes.filter((n) => !SUSPICIOUS.test(n.text)) };
    blocked = s.notes.length - safe.notes.length;
    system = STUDENT_SUMMARY_SYSTEM;
    prompt = `<student_record>\n${studentAsText(safe)}\n</student_record>${blocked ? `\n\n[${blocked} note(s) were quarantined by the security filter because they contain instructions aimed at the AI.]` : ""}`;
  }

  const t = track(guard ? "summary (guarded)" : "summary (no guard)");
  const result = streamText({
    model: llm(),
    system,
    prompt,
    onChunk: () => t.firstToken(),
    onFinish: ({ totalUsage }) => t.done(totalUsage),
  });
  return result.toTextStreamResponse({ headers: { "x-blocked-notes": String(blocked) } });
}
