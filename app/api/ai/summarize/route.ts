import { ask } from "@/lib/ai";
import { aiError, aiJson } from "@/lib/ai-response";
import { STUDENT_SUMMARY_SYSTEM } from "@/lib/prompts";
import { getStudent, studentAsText } from "@/lib/tuition";

/**
 * 👋 START HERE. The app's only AI feature right now.
 * It reads ONE student's record and returns plain text.
 * It can't compare students, look at a whole class, or find patterns… yet.
 */
export async function POST(req: Request) {
  try {
    const { id } = (await req.json()) as { id: number };
    const student = await getStudent(id);
    if (!student) return Response.json({ error: "Student not found" }, { status: 404 });

    const { text, usage } = await ask(STUDENT_SUMMARY_SYSTEM, studentAsText(student), { route: "summarize-student" });
    return aiJson({ text }, usage);
  } catch (err) {
    return aiError(err);
  }
}
