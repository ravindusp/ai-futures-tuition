import { generateText, Output } from "ai";
import { facts } from "@/lib/copilot-data";
import { db, schema } from "@/lib/db";
import { llm, track } from "@/lib/llm";
import { quizSchema } from "@/lib/schemas";

export const maxDuration = 60;

const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ";

/** Picks the class's weakest topic (from real marks) and has the AI write a 5-question quiz on it. */
export async function POST(req: Request) {
  const { classId, topic: forced } = (await req.json()) as { classId: number; topic?: string };
  const f = await facts();
  const cls = f.classById.get(classId);
  if (!cls) return Response.json({ error: "Unknown class" }, { status: 404 });
  const topics = f.topicStats.filter((t) => t.classId === classId).sort((a, b) => a.avgPct - b.avgPct);
  const topic = forced || topics[0]?.topic || cls.subject;

  const t = track("quiz-generate");
  const { output, totalUsage } = await generateText({
    model: llm(),
    output: Output.object({ schema: quizSchema }),
    system: `You write fast, fun multiple-choice quizzes for Sri Lankan ${cls.level} students (${cls.subject}), played live on phones with a 20-second timer.
Exactly 5 questions on the topic. Each: a short question answerable in 15 seconds without paper, exactly 4 short options (max 40 chars each), one correct.
Vary which option index is correct. Start easy, finish harder. Write maths with Unicode symbols, never ^ or LaTeX: cm², x³, √2, π, ×, ÷, ≤, θ (e.g. "2x + 3 = 11", "|a| = 5"). Title max 6 words.`,
    prompt: `Topic: ${topic} (the class average on this topic is ${Math.round(topics[0]?.avgPct ?? 0)}%, so focus on the core ideas they are getting wrong).`,
  });
  await t.done(totalUsage);

  const questions = output.questions
    .filter((q) => q.options.length >= 2)
    .slice(0, 5)
    .map((q) => ({ ...q, options: q.options.slice(0, 4), answer: Math.min(Math.max(q.answer, 0), Math.min(q.options.length, 4) - 1) }));

  let code = "";
  for (let i = 0; i < 4; i++) code += LETTERS[Math.floor(Math.random() * LETTERS.length)];
  const hostKey = crypto.randomUUID();
  await db.insert(schema.quizSessions).values({ code, classId, title: output.title, topic, questions, hostKey });
  return Response.json({ code, hostKey, title: output.title, topic, questions });
}
