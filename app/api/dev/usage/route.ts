import { desc } from "drizzle-orm";
import { db, schema } from "@/lib/db";

export async function GET() {
  const rows = await db.select().from(schema.aiCalls).orderBy(desc(schema.aiCalls.id)).limit(15);
  return Response.json({ rows, usdToLkr: Number(process.env.USD_TO_LKR ?? 300) });
}
