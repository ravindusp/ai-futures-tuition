<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project conventions (AI Futures starter)

### ⚠️ Database rules (read first)

- The student's laptop and their live site share ONE Postgres database (`DATABASE_URL`). There is no separate dev database.
- NEVER run `npm run db:seed`, `npm run db:reset`, `drizzle-kit push`, or any `DROP`/`TRUNCATE`/`DELETE FROM` without a `WHERE`. They wipe the live app's data. The seed script refuses unless `CONFIRM_WIPE=yes` is set: never set it yourself; only the student may, after you explain it deletes everything.
- Schema changes: additive only (new tables/columns). Edit `db/schema.ts` → `npm run db:generate` → `npm run db:migrate` → commit the `drizzle/` folder. Never drop or rename tables/columns.
- Never edit or delete files in `drizzle/` that are already committed.

- Next.js App Router + TypeScript + Tailwind + shadcn/ui (`npx shadcn@latest add <component>`). `cacheComponents` is OFF; pages use `export const dynamic = "force-dynamic"` (set in the root layout).
- Database: Drizzle ORM + plain Postgres via `DATABASE_URL` (`lib/db.ts`). Do NOT use provider-specific SDKs (no supabase-js, no @neondatabase/serverless). Schema in `db/schema.ts`; after changing it run `npm run db:generate` and commit the migration in `drizzle/`.
- LLM: all calls go through `lib/ai.ts` using the OpenAI-compatible Chat Completions API (`openai` npm package) with `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`. Default model `deepseek/deepseek-v4.1-flash-1017` (via OpenRouter) is multimodal (images via `image_url` content parts). Spread `reasoningParams()` into every request so `LLM_REASONING_EFFORT` (none/minimal/low/medium/high/xhigh/max; GLM models need at least low) applies. Keep the provider fallback chain working.
- Every AI route must return usage for the dev panel: `return aiJson({...}, usage)` from `lib/ai-response.ts`, where `usage` is an `AiUsage` or `AiUsage[]` (one per model call). Increase `steps` when doing tool-call loops. Set `firstTokenMs` properly when streaming.
- Call AI routes from client components with `callAi(url, body)` from `lib/dev-usage.ts` (it records usage). For streaming routes, call `recordUsage([...])` yourself when the stream finishes.
- Never hard-code API keys. Never commit `.env.local`.
- Hosting: the Lab Hub builds the `Dockerfile` on a Coolify server. At container start it runs `scripts/db-setup.ts` (migrations + seed once), then the Next.js standalone server. Deploys are triggered from the hub ("Deploy latest from GitHub") after a push to `main`, not automatically. There is no Vercel project and no preview URLs. If you add files the server needs at runtime outside the Next build (e.g. a new folder imported by `scripts/` or `seed/`), add a `COPY` line for it in the Dockerfile's run stage.
- The laptop and the live site share ONE Postgres database. NEVER run `npm run db:seed` or `db:reset` (they delete all rows and reload sample data). Only additive schema changes: never drop or rename tables/columns.
- `lib/db.ts` and anything importing it are server-only. Never import them (directly or indirectly) from a `"use client"` component; put shared constants/types in a separate file.
