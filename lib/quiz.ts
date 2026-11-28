import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { QUESTION_SECONDS, type Quiz } from "@/lib/schemas";

const { quizSessions, quizPlayers, quizAnswers } = schema;

export async function getSession(code: string) {
  const [s] = await db.select().from(quizSessions).where(eq(quizSessions.code, code.toUpperCase()));
  return s ?? null;
}

/** Everything a screen needs. Answers are hidden from players until the reveal. */
export async function quizState(code: string, opts: { host?: boolean; playerId?: number } = {}) {
  const s = await getSession(code);
  if (!s) return null;
  const quiz = s.questions as Quiz["questions"];
  const players = await db.select().from(quizPlayers).where(eq(quizPlayers.sessionId, s.id));
  const answers = await db.select().from(quizAnswers).where(eq(quizAnswers.sessionId, s.id));
  const scores = new Map<number, number>();
  for (const a of answers) scores.set(a.playerId, (scores.get(a.playerId) ?? 0) + a.points);
  const leaderboard = players
    .map((p) => ({ id: p.id, name: p.name, score: scores.get(p.id) ?? 0 }))
    .sort((a, b) => b.score - a.score);
  const current = answers.filter((a) => a.questionIndex === s.currentIndex);
  const q = quiz[s.currentIndex];
  const revealed = s.status === "reveal" || s.status === "done";
  const elapsed = s.questionStartedAt ? (Date.now() - s.questionStartedAt.getTime()) / 1000 : 0;
  const mine = opts.playerId ? current.find((a) => a.playerId === opts.playerId) : undefined;

  return {
    code: s.code,
    title: s.title,
    topic: s.topic,
    status: s.status,
    index: s.currentIndex,
    total: quiz.length,
    secondsLeft: s.status === "question" ? Math.max(0, Math.ceil(QUESTION_SECONDS - elapsed)) : 0,
    question: s.status === "lobby" ? null : { question: q.question, options: q.options, answer: revealed || opts.host ? q.answer : null, explanation: revealed ? q.explanation : null },
    counts: q.options.map((_, i) => current.filter((a) => a.choice === i).length),
    answered: current.length,
    players: players.map((p) => ({ id: p.id, name: p.name })),
    leaderboard: leaderboard.slice(0, 10),
    me: opts.playerId
      ? {
          answered: !!mine,
          correct: revealed ? mine?.correct ?? false : null,
          points: revealed ? mine?.points ?? 0 : null,
          score: scores.get(opts.playerId) ?? 0,
          rank: leaderboard.findIndex((l) => l.id === opts.playerId) + 1,
        }
      : null,
  };
}
export type QuizState = NonNullable<Awaited<ReturnType<typeof quizState>>>;

export async function answer(code: string, playerId: number, choice: number) {
  const s = await getSession(code);
  if (!s || s.status !== "question" || !s.questionStartedAt) return { ok: false };
  const q = (s.questions as Quiz["questions"])[s.currentIndex];
  const elapsed = (Date.now() - s.questionStartedAt.getTime()) / 1000;
  if (elapsed > QUESTION_SECONDS + 1) return { ok: false };
  const correct = choice === q.answer;
  const points = correct ? Math.round(1000 - (Math.min(elapsed, QUESTION_SECONDS) / QUESTION_SECONDS) * 500) : 0;
  await db.insert(quizAnswers).values({ sessionId: s.id, playerId, questionIndex: s.currentIndex, choice, correct, points }).onConflictDoNothing();
  return { ok: true };
}

export async function control(code: string, action: "start" | "reveal" | "next") {
  const s = await getSession(code);
  if (!s) return;
  const total = (s.questions as unknown[]).length;
  if (action === "start") await db.update(quizSessions).set({ status: "question", currentIndex: 0, questionStartedAt: new Date() }).where(eq(quizSessions.id, s.id));
  if (action === "reveal") await db.update(quizSessions).set({ status: "reveal" }).where(and(eq(quizSessions.id, s.id), eq(quizSessions.status, "question")));
  if (action === "next") {
    if (s.currentIndex + 1 >= total) await db.update(quizSessions).set({ status: "done" }).where(eq(quizSessions.id, s.id));
    else await db.update(quizSessions).set({ status: "question", currentIndex: sql`${quizSessions.currentIndex} + 1`, questionStartedAt: new Date() }).where(eq(quizSessions.id, s.id));
  }
}
