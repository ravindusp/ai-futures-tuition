import { answer } from "@/lib/quiz";

export async function POST(req: Request, ctx: RouteContext<"/api/quiz/[code]/answer">) {
  const { code } = await ctx.params;
  const { playerId, choice } = (await req.json()) as { playerId: number; choice: number };
  return Response.json(await answer(code, Number(playerId), Number(choice)));
}
