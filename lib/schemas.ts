import { z } from "zod";

/** Schemas shared by server routes and client `useObject` hooks. */

export const insightsSchema = z.object({
  insights: z.array(
    z.object({
      title: z.string(),
      body: z.string(),
      tone: z.enum(["good", "warning", "danger", "security"]),
      studentId: z.number().int().nullable(),
      classId: z.number().int().nullable(),
    })
  ),
});
export type Insights = z.infer<typeof insightsSchema>;

export const KPI_KEYS = ["students", "attendanceLastWeek", "collectedThisMonth", "outstandingTotal", "avgMark", "atRisk"] as const;
export const CHART_KEYS = ["attendance_trend", "fee_collection", "class_comparison", "topic_weakness"] as const;
export const ACTION_TYPES = ["message_parent", "open_student", "open_class", "start_quiz", "fix_data"] as const;

/**
 * An AI-composed report. The model chooses WHICH facts to show and explains them;
 * every number on screen comes from code (KPI keys, chart keys and outlier ids point at computed data).
 * Flat block shape (every field always present) keeps strict structured output reliable and streaming simple.
 */
export const reportSchema = z.object({
  title: z.string(),
  headline: z.string().describe("One punchy sentence: the single most important finding"),
  healthScore: z.number().int().describe("0–100 overall health of the classes, your judgement from the facts"),
  summary: z.string().describe("3–4 sentence executive summary"),
  blocks: z.array(
    z.object({
      kind: z.enum(["kpis", "chart", "outliers", "insight", "actions"]),
      title: z.string(),
      commentary: z.string().describe("1–2 sentences explaining what this block shows and why it matters"),
      kpiKeys: z.array(z.enum(KPI_KEYS)).describe("kind=kpis: which KPIs to show, else []"),
      chart: z.enum([...CHART_KEYS, "none"]).describe('kind=chart: which chart, else "none"'),
      outlierIds: z.array(z.string()).describe("kind=outliers: ids from the outliers list, else []"),
      tone: z.enum(["good", "warning", "danger", "security", "neutral"]),
      actions: z
        .array(
          z.object({
            label: z.string(),
            why: z.string(),
            type: z.enum(ACTION_TYPES),
            studentId: z.number().int().nullable(),
            classId: z.number().int().nullable(),
          })
        )
        .describe("kind=actions: 3–5 concrete next steps, else []"),
    })
  ),
});
export type Report = z.infer<typeof reportSchema>;
