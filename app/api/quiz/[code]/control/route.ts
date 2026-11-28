import { control, getSession } from "@/lib/quiz";

export async function POST(req: Request, ctx: RouteContext<"/api/quiz/[code]/control">) {
  const { code } = await ctx.params;
  const { action, hostKey } = (await req.json()) as { action: "start" | "reveal" | "next"; hostKey?: string };
  const s = await getSession(code);
  if (!s || !s.hostKey || s.hostKey !== hostKey) return Response.json({ error: "Only the host can control the quiz" }, { status: 403 });
  if (!["start", "reveal", "next"].includes(action)) return Response.json({ error: "bad action" }, { status: 400 });
  await control(code, action);
  return Response.json({ ok: true });
}
