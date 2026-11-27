import { AiConfigError, type AiUsage } from "@/lib/ai";

/** Standard JSON shape for AI routes, so the dev panel can read `usage`. */
export function aiJson<T extends object>(data: T, usage: AiUsage | AiUsage[]) {
  return Response.json({ ...data, usage: Array.isArray(usage) ? usage : [usage] });
}

export function aiError(err: unknown) {
  const message = err instanceof Error ? err.message : "Something went wrong";
  const status = err instanceof AiConfigError ? 500 : 502;
  console.error("[ai]", err);
  return Response.json({ error: message }, { status });
}
