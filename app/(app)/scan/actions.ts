"use server";

import { revalidatePath } from "next/cache";
import { db, schema } from "@/lib/db";

type Row = { studentId: number | null; present: boolean; score: number | null };

export async function saveScan(input: { classId: number; kind: "attendance" | "marks"; date: string; title: string; topic: string; maxMarks: number; rows: Row[] }) {
  const rows = input.rows.filter((r) => r.studentId);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : new Date().toISOString().slice(0, 10);
  if (input.kind === "attendance") {
    for (const r of rows) {
      await db
        .insert(schema.attendance)
        .values({ classId: input.classId, studentId: r.studentId!, date, present: r.present })
        .onConflictDoUpdate({ target: [schema.attendance.classId, schema.attendance.studentId, schema.attendance.date], set: { present: r.present } });
    }
  } else {
    const [a] = await db
      .insert(schema.assessments)
      .values({ classId: input.classId, title: input.title || "Scanned test", topic: input.topic || "General", date, maxMarks: input.maxMarks || 50 })
      .returning();
    const marks = rows.filter((r) => r.score != null).map((r) => ({ assessmentId: a.id, studentId: r.studentId!, score: Math.round(r.score!) }));
    if (marks.length) await db.insert(schema.marks).values(marks).onConflictDoNothing();
  }
  revalidatePath("/", "layout");
  return { saved: rows.length, date };
}
