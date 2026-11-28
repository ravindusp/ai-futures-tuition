"use server";

import { revalidatePath } from "next/cache";
import { db, schema } from "@/lib/db";

export async function addNote(formData: FormData) {
  const studentId = Number(formData.get("studentId"));
  const text = String(formData.get("text") ?? "").trim();
  if (!studentId || !text) return;
  await db.insert(schema.notes).values({ studentId, text, date: new Date().toISOString().slice(0, 10) });
  revalidatePath(`/students/${studentId}`);
}
