import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const llm = Boolean(process.env.LLM_API_KEY && process.env.LLM_BASE_URL && process.env.LLM_MODEL);
  try {
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, db: true, llm });
  } catch (err) {
    return Response.json(
      { ok: false, db: false, llm, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
