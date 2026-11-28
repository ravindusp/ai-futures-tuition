/**
 * Showcase-only seed data, built on top of the starter's data.json:
 *  - monthly fee payments (with realistic arrears)
 *  - two planted data-entry errors for the AI report to catch
 */
import { and, eq } from "drizzle-orm";
import { schema } from "../lib/db";

type Data = {
  classes: { id: number; monthlyFee: number }[];
  enrollments: { studentId: number; classId: number }[];
  students: { id: number; joinedAt: string }[];
};

// Deterministic PRNG so every reseed gives the same data
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const MONTHS = ["2026-08", "2026-09", "2026-10", "2026-11"];
const STOPPED_COMING = new Set([90, 43, 60, 120]); // see seed-tools/tuition/ANSWER_KEY.md

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function seedShowcaseExtras(tx: any, data: Data) {
  const rand = rng(42);
  const fee = new Map(data.classes.map((c) => [c.id, c.monthlyFee]));
  const joined = new Map(data.students.map((s) => [s.id, s.joinedAt.slice(0, 7)]));

  const rows: (typeof schema.payments.$inferInsert)[] = [];
  for (const e of data.enrollments) {
    for (const month of MONTHS) {
      if ((joined.get(e.studentId) ?? "") > month) continue;
      let paid = true;
      if (month === "2026-11") paid = rand() > 0.14;
      else if (month === "2026-10") paid = rand() > 0.04;
      if (STOPPED_COMING.has(e.studentId) && month >= "2026-10") paid = false;
      if (e.studentId === 2 && month === "2026-10") paid = false; // note: "Fee for October pending."
      const day = 1 + Math.floor(rand() * 9);
      rows.push({
        studentId: e.studentId,
        classId: e.classId,
        month,
        amount: fee.get(e.classId)!,
        paidAt: paid ? `${month}-${String(day).padStart(2, "0")}` : null,
      });
    }
  }
  for (let i = 0; i < rows.length; i += 500) await tx.insert(schema.payments).values(rows.slice(i, i + 500));

  // Planted data error 1: a score above the maximum (typo: 83 instead of 33 on a /50 quiz)
  const { marks } = schema;
  await tx
    .update(marks)
    .set({ score: 83 })
    .where(and(eq(marks.assessmentId, 27), eq(marks.studentId, 79)));

  // Planted data error 2: a mark entered for a student who isn't in that class
  // (O/L student #6 given a mark on A/L Physics Quiz 6)
  await tx.insert(marks).values({ assessmentId: 14, studentId: 6, score: 41 }).onConflictDoNothing();
}
