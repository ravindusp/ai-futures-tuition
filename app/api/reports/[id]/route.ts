import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";

export async function GET(_req: Request, ctx: RouteContext<"/api/reports/[id]">) {
  const { id } = await ctx.params;
  const [r] = await db.select().from(schema.reports).where(eq(schema.reports.id, Number(id)));
  if (!r) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(r);
}
