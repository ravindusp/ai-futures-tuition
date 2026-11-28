# Tuition.ai: AI Futures showcase

The fully upgraded version of the **Tuition Manager** starter. Same data and stack, with AI built into every screen.

| Feature | Where | What the AI does |
|---|---|---|
| **Copilot** (⌘J) | everywhere | Reads data through tools, answers with **generative UI** (student cards, charts, anomaly cards, phone message previews, class plans) and **drives the app** (navigates, filters, highlights rows). Page-aware. |
| **AI briefing** | Dashboard | 4 streamed insights from pre-computed facts |
| **Red-team demo** | Student page | Guardrail switch: off = a note hijacks the AI (🚨 stamp), on = quarantined |
| **Parent messages** | Student page / copilot | WhatsApp draft in English, Sinhala or Tamil on a phone mockup, approved by the teacher |
| **AI Reports** | /reports | Streams a structured report: KPIs, charts, outliers, action plan. Saved history, Present mode (← →), PDF |
| **Scan a register** | /scan | Vision model reads a handwritten sheet, matches names, asks when unsure, saves after approval |
| **Live quiz** | /quiz → /host/CODE → /play/CODE | Quiz on the class's weakest topic; the room plays on phones |
| **⌘K** | everywhere | Jump anywhere or "Ask AI: …" |
| **Dev panel** | bottom centre | Time to first token, tool steps, tokens, cost per call in rupees |

**Design rule: code computes, AI explains.** `lib/insights.ts` finds every outlier (declines, dropouts, fees,
topic gaps, data errors, prompt injections) with plain TypeScript. The model only chooses and explains, and reports
reference facts by id, so it can't invent a number.

## Stack
Next.js 16 · Tailwind 4 · shadcn/ui with the tweakcn **MX-Brutalist** theme · Vercel AI SDK v7 (`streamText`, tools,
`Output.object`, vision) · assistant-ui (floating modal + toolkit renderers) · Drizzle + Postgres · Recharts · motion.

## Run locally
```bash
cp .env.example .env.local   # fill DATABASE_URL + LLM_*
npm install
npm run db:migrate           # migrations + seed (only seeds an empty DB)
npm run dev
```
Seed extras (fees, planted data errors) live in `seed/extras.ts`.

## Deploy (Vercel + Neon)
Import the repo, add Neon from Storage, set the `LLM_*` env vars, deploy. The build runs migrations and seeds once.
Set `PUBLIC_URL` to the deployed URL so the quiz QR code works on phones.
