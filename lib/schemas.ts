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
