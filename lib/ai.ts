import OpenAI from "openai";

/**
 * ⚠️ This AI helper is INTENTIONALLY BASIC. Making it better is your job today.
 *
 *  - No tools       → the model can't see your app's data
 *  - No streaming   → you wait for the whole answer
 *  - No caching     → the full prompt is re-sent every time
 *  - No memory      → every call starts from scratch
 *  - Text only      → no structured output, no UI
 *  - Thinking OFF   → LLM_REASONING_EFFORT=none (try low → max and watch 🧠 in the dev panel)
 *
 * Watch the dev panel (bottom of the page) while you improve it.
 */

export type AiUsage = {
  route: string;
  provider: string;
  model: string;
  latencyMs: number;
  firstTokenMs: number; // same as latency until you add streaming
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
  reasoningTokens: number; // "thinking" tokens: 0 while thinking is off
  costUsd: number | null;
  steps: number; // becomes > 1 once you add tool calling
};

type Provider = { name: string; apiKey: string; baseURL: string; model: string };

/** Primary provider + optional fallbacks, all OpenAI-compatible. */
function providers(): Provider[] {
  const list: Provider[] = [];
  const add = (name: string, key?: string, base?: string, model?: string) => {
    if (key && base && model) list.push({ name, apiKey: key, baseURL: base, model });
  };
  add("primary", process.env.LLM_API_KEY, process.env.LLM_BASE_URL, process.env.LLM_MODEL);
  add("fallback-1", process.env.LLM_FALLBACK_1_KEY, process.env.LLM_FALLBACK_1_BASE_URL, process.env.LLM_FALLBACK_1_MODEL);
  add("fallback-2", process.env.LLM_FALLBACK_2_KEY, process.env.LLM_FALLBACK_2_BASE_URL, process.env.LLM_FALLBACK_2_MODEL);
  return list;
}

export class AiConfigError extends Error {}

/**
 * Ask the model one question. Returns the text answer + usage numbers for the dev panel.
 */
export async function ask(
  system: string,
  user: string,
  opts: { route?: string } = {}
): Promise<{ text: string; usage: AiUsage }> {
  const list = providers();
  if (list.length === 0) {
    throw new AiConfigError(
      "No LLM configured. Locally: paste the block from step 3 on the AI Futures Lab Hub into .env.local and restart npm run dev. Live site: tell the presenter (the hub sets LLM_API_KEY, LLM_BASE_URL and LLM_MODEL)."
    );
  }

  let lastError: unknown;
  for (const p of list) {
    const started = Date.now();
    try {
      const client = new OpenAI({ apiKey: p.apiKey, baseURL: p.baseURL, maxRetries: 1, timeout: 60_000 });
      const res = await client.chat.completions.create({
        model: p.model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        ...reasoningParams(),
      });
      const latencyMs = Date.now() - started;
      const u = res.usage as
        | (OpenAI.CompletionUsage & { cost?: number })
        | undefined;
      return {
        text: res.choices[0]?.message?.content ?? "",
        usage: {
          route: opts.route ?? "ai",
          provider: providerLabel(p),
          model: p.model,
          latencyMs,
          firstTokenMs: latencyMs,
          inputTokens: u?.prompt_tokens ?? 0,
          cachedTokens: u?.prompt_tokens_details?.cached_tokens ?? 0,
          outputTokens: u?.completion_tokens ?? 0,
          reasoningTokens: u?.completion_tokens_details?.reasoning_tokens ?? 0,
          costUsd: typeof u?.cost === "number" ? u.cost : null,
          steps: 1,
        },
      };
    } catch (err) {
      lastError = err;
      console.warn(`[ai] ${p.name} failed, trying next provider`, err instanceof Error ? err.message : err);
    }
  }
  throw lastError;
}

/**
 * Thinking / reasoning. Set LLM_REASONING_EFFORT to none | minimal | low | medium | high | xhigh | max.
 * More thinking = smarter on hard problems, but slower and more tokens.
 */
export function reasoningParams(): Record<string, unknown> {
  const effort = process.env.LLM_REASONING_EFFORT?.trim();
  return effort ? { reasoning_effort: effort } : {};
}

function providerLabel(p: Provider) {
  try {
    return `${p.name} · ${new URL(p.baseURL).hostname.replace(/^api\./, "")}`;
  } catch {
    return p.name;
  }
}
