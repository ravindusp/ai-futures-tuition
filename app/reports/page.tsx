import { desc, eq } from "drizzle-orm";
import type { Report } from "@/lib/schemas";
import { ReportStudio, type ReportData } from "@/components/reports/report-view";
import { facts } from "@/lib/copilot-data";
import { db, schema } from "@/lib/db";

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  const { id } = (await searchParams) as { id?: string };
  const f = await facts();
  const history = await db
    .select({ id: schema.reports.id, title: schema.reports.title, scope: schema.reports.scope, createdAt: schema.reports.createdAt })
    .from(schema.reports)
    .orderBy(desc(schema.reports.id))
    .limit(10);

  const [initial] = id
    ? await db.select().from(schema.reports).where(eq(schema.reports.id, Number(id)))
    : await db.select().from(schema.reports).orderBy(desc(schema.reports.id)).limit(1);

  const data: ReportData = {
    asOf: f.asOf,
    kpis: f.kpis as unknown as Record<string, number>,
    outliers: f.outliers,
    weeklyAttendance: f.weeklyAttendance,
    feeByMonth: f.feeByMonth,
    classSummary: f.classSummary,
    topicStats: f.topicStats,
    classes: f.classSummary.map((c) => ({ id: c.id, name: c.name })),
    history: history.map((h) => ({ ...h, createdAt: h.createdAt.toISOString() })),
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="print:hidden">
        <h2 className="text-3xl font-black tracking-tight">AI Reports</h2>
        <p className="text-muted-foreground">A full analysis of your classes: outliers, trends and an action plan, composed live by AI from your data.</p>
      </div>
      <ReportStudio data={data} initial={(initial?.blocks as Report) ?? null} />
    </div>
  );
}
