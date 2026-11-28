import { db, schema } from "@/lib/db";
import { getSession } from "@/lib/quiz";

export async function POST(req: Request, ctx: RouteContext<"/api/quiz/[code]/join">) {
  const { code } = await ctx.params;
  const { name } = (await req.json()) as { name: string };
  const clean = String(name ?? "").replace(/[^\p{L}\p{N} .'-]/gu, "").trim().slice(0, 20);
  if (!clean) return Response.json({ error: "Enter a name" }, { status: 400 });
  const s = await getSession(code);
  if (!s) return Response.json({ error: "No quiz with that code" }, { status: 404 });
  const [p] = await db.insert(schema.quizPlayers).values({ sessionId: s.id, name: clean }).returning();
  return Response.json({ playerId: p.id, name: p.name });
}
