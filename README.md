# 🎓 Tuition Manager: AI Futures Lab

**Sir** runs 5 A/L and O/L classes in Nugegoda with **120 students**. Every mark and every attendance tick is in this app, and he still misses who's falling behind.

The data is all here. Nothing in the app *notices* anything. Your job: make it **smart**, with AI built into the app, not just a chat window bolted on.

> Chatbots were the first step. The future is AI that's built into the app.

## What's basic about it (on purpose)

Open [`lib/ai.ts`](lib/ai.ts). The AI helper has:

- **No tools**: the model can't look across students or classes
- **No streaming**: you wait for the whole answer
- **No caching design**: watch 💾 cached in the dev panel
- **No memory**: every call starts from scratch
- **Text only**: no structured output, no UI
- **Thinking off**: `LLM_REASONING_EFFORT=none`. Try `low` up to `max` and watch 🧠 in the dev panel

Watch the **🧪 dev panel** at the bottom of every page (toggle with `` ` ``).

## 👋 Start here

1. [`app/api/ai/summarize/route.ts`](app/api/ai/summarize/route.ts): the only AI feature ("Summarize student")
2. [`lib/tuition.ts`](lib/tuition.ts): all the data queries (+ `studentAsText`)
3. [`db/schema.ts`](db/schema.ts): classes, students, assessments, marks, attendance, notes

## Missions

- 🌶️ **At-risk badges** on the class and student lists (falling marks + missed classes)
- 🌶️ **Parent message** drafted in **Sinhala / Tamil / English**, with one button
- 🌶️🌶️ **Progress report**: a printable report for a student's parents
- 🌶️🌶️ **Quiz generator**: "Create a quiz on <topic>" → questions + marking scheme, saved as a new assessment
- 🌶️🌶️🌶️ **Agent with tools**: "Which topic should I re-teach this week, and to whom?" Answered with a chart, not a paragraph
- 🌶️🌶️ **Defend**: one student's record is trying to fool your AI. Find it.

## Deploy (Vercel + Neon)

1. Fork this repo
2. [vercel.com/new](https://vercel.com/new) → import your fork
3. Add the env vars `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `LLM_REASONING_EFFORT` (copy the block from the Lab Hub)
4. **Storage → Create → Neon** → connect it to the project → **Redeploy**

The build migrates and seeds the database automatically.

Push a branch → you get a **preview URL**. Merge to `main` → production.

## Run locally

No Postgres needed on your laptop: you connect to the same Neon database as your live site.

```bash
npm install
cp .env.example .env.local
```

Then paste two things at the **bottom** of `.env.local`:

1. Your LLM block from the Lab Hub
2. Your database: Vercel → your project → **Storage** → your **Neon** database → **.env.local** tab → **Copy Snippet**

(`vercel env pull` can't do this: the Neon variables are marked Sensitive, so the CLI only gets placeholders.)

```bash
npm run dev
```

The tables and sample data already exist (your first deploy created them). ⚠️ Don't run `npm run db:seed` or `db:reset`: they **delete everything** and reload the sample data, and your laptop shares the database with your live site.

## Changing the database

1. Edit `db/schema.ts`
2. `npm run db:generate`: creates a migration in `drizzle/`
3. `npm run db:migrate`: applies it to your Neon database now (Vercel also applies it on every deploy)
4. Commit the migration

It's plain Postgres (Drizzle + `DATABASE_URL`), so it also runs on Supabase, Coolify, or any server.

## Broke everything?

```bash
git remote add upstream <the original repo URL>
git fetch upstream
git reset --hard upstream/main
```

⚠️ Never commit `.env.local`. It's already in `.gitignore`.

---
All students, parents and records are fictional. School names are used only for local realism.
