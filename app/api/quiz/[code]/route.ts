import { getSession, quizState } from "@/lib/quiz";

export async function GET(req: Request, ctx: RouteContext<"/api/quiz/[code]">) {
  const { code } = await ctx.params;
  const url = new URL(req.url);
  const key = url.searchParams.get("host");
  const s = key ? await getSession(code) : null;
  const host = Boolean(key && s?.hostKey && s.hostKey === key); // only the host sees answers early
  const state = await quizState(code, { host, playerId: Number(url.searchParams.get("player")) || undefined });
  if (!state) return Response.json({ error: "No quiz with that code" }, { status: 404 });
  return Response.json(state, { headers: { "cache-control": "no-store" } });
}
