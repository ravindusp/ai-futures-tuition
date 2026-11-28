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

export const scanSchema = z.object({
  kind: z.enum(["attendance", "marks"]).describe("attendance = a register with ticks/crosses; marks = a list of scores"),
  title: z.string().describe("Heading on the sheet, or a short description"),
  date: z.string().describe("Date on the sheet as YYYY-MM-DD, or empty string if none"),
  topic: z.string().describe("Topic for a marks sheet, else empty string"),
  maxMarks: z.number().int().describe("Out of how many marks (e.g. 50), or 0 for attendance"),
  rows: z.array(
    z.object({
      name: z.string().describe("The student's name exactly as written"),
      present: z.boolean().describe("attendance: true if ticked/present"),
      score: z.number().nullable().describe("marks: the score, or null if absent/blank"),
      unclear: z.boolean().describe("true if the handwriting was hard to read"),
    })
  ),
});
export type Scan = z.infer<typeof scanSchema>;

export const quizSchema = z.object({
  title: z.string(),
  questions: z.array(
    z.object({
      question: z.string().describe("Short question, max 140 characters"),
      options: z.array(z.string()).describe("Exactly 4 short options"),
      answer: z.number().int().describe("Index 0–3 of the correct option"),
      explanation: z.string().describe("One sentence on why it's right"),
    })
  ),
});
export type Quiz = z.infer<typeof quizSchema>;
export const QUESTION_SECONDS = 20;
