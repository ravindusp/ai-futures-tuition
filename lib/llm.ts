import "server-only";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModelUsage } from "ai";
import { db, schema } from "@/lib/db";

/**
 * The upgraded AI layer: Vercel AI SDK on any OpenAI-compatible provider.
 * Streaming, tools, structured output and vision all go through `llm()`.
 */

export function llmConfigured() {
  return Boolean(process.env.LLM_API_KEY && process.env.LLM_BASE_URL && process.env.LLM_MODEL);
}

export function modelName() {
  return process.env.LLM_MODEL ?? "unknown";
}

/** reasoning_effort: off | low | medium | high | xhigh | max (Command Code); "none" on OpenRouter. */
function effort(override?: string) {
  return override ?? process.env.LLM_REASONING_EFFORT?.trim() ?? undefined;
}

export function llm(opts: { effort?: string } = {}) {
  const e = effort(opts.effort);
  const provider = createOpenAICompatible({
    name: "llm",
    baseURL: process.env.LLM_BASE_URL ?? "",
    apiKey: process.env.LLM_API_KEY ?? "",
    includeUsage: true,
    supportsStructuredOutputs: true,
    transformRequestBody: (body) => (e ? { ...body, reasoning_effort: e } : body),
  });
  return provider.chatModel(modelName());
}

// ── Usage logging for the dev panel ─────────────────────────────────

const PRICE_IN = Number(process.env.LLM_PRICE_INPUT_PER_M ?? 0.1);
const PRICE_CACHED = Number(process.env.LLM_PRICE_CACHED_PER_M ?? 0.02);
const PRICE_OUT = Number(process.env.LLM_PRICE_OUTPUT_PER_M ?? 0.4);

export function estimateCostUsd(u: { inputTokens: number; cachedTokens: number; outputTokens: number }) {
  return ((u.inputTokens - u.cachedTokens) * PRICE_IN + u.cachedTokens * PRICE_CACHED + u.outputTokens * PRICE_OUT) / 1e6;
}

/** Start a timer; call `.firstToken()` on the first streamed chunk and `.done()` at the end. */
export function track(route: string) {
  const started = Date.now();
  let first: number | null = null;
  return {
    firstToken() {
      if (first == null) first = Date.now() - started;
    },
    /** Pass as streamText's onChunk: records the first real token (text, reasoning or tool call). */
    onChunk: ({ chunk }: { chunk: { type: string } }) => {
      if (first == null && /text-delta|reasoning-delta|tool-input-start|tool-call/.test(chunk.type)) first = Date.now() - started;
    },
    async done(usage: LanguageModelUsage | undefined, steps = 1) {
      const latencyMs = Date.now() - started;
      const row = {
        route,
        model: modelName(),
        latencyMs,
        firstTokenMs: first ?? latencyMs,
        inputTokens: usage?.inputTokens ?? 0,
        cachedTokens: usage?.inputTokenDetails?.cacheReadTokens ?? 0,
        outputTokens: usage?.outputTokens ?? 0,
        reasoningTokens: usage?.outputTokenDetails?.reasoningTokens ?? 0,
        steps,
      };
      try {
        await db.insert(schema.aiCalls).values({ ...row, costUsd: estimateCostUsd(row) });
      } catch (err) {
        console.warn("[llm] could not log usage", err);
      }
    },
  };
}
