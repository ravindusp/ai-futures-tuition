import Link from "next/link";
import { notFound } from "next/navigation";
import { ClassActions, TestTrend, TopicBars } from "@/components/classes/class-widgets";
import { gradeOf, pctText } from "@/components/gen/bits";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { classOverview } from "@/lib/copilot-data";
import { getClass } from "@/lib/tuition";
import { lkr } from "@/lib/types";
import { cn } from "@/lib/utils";

export default async function ClassPage({ params }: PageProps<"/classes/[id]">) {
  const { id } = await params;
  const data = await getClass(Number(id));
  if (!data) notFound();
  const o = await classOverview(Number(id));
  if ("error" in o) notFound();
  const { cls, tests, roster } = data;
  const absent = new Set(o.absentRecently.map((r) => r.id));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="brutal flex flex-wrap items-center justify-between gap-4 bg-sidebar p-5 text-sidebar-foreground">
        <div>
          <div className="font-mono text-xs uppercase tracking-widest opacity-70">{cls.level} · {cls.subject}</div>
          <h2 className="text-3xl font-black tracking-tight">{cls.name}</h2>
          <p className="text-sm opacity-80">{cls.day} · {cls.time} · {lkr(cls.monthlyFee)}/month</p>
        </div>
        <div className="flex gap-3">
          {[
            ["Students", String(o.students)],
            ["Average", pctText(o.avgPct)],
            ["Attendance", pctText(o.attendancePct)],
          ].map(([k, v]) => (
            <div key={k} className="border-2 border-sidebar-border bg-sidebar-accent px-3 py-2 text-center">
              <div className="font-mono text-2xl font-bold leading-none">{v}</div>
              <div className="text-[10px] uppercase opacity-80">{k}</div>
            </div>
          ))}
        </div>
      </div>

      <ClassActions classId={cls.id} name={cls.name} weakest={o.weakestTopic} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Average by topic</CardTitle>
            <CardDescription>{o.weakestTopic ? <>Weakest: <b className="text-secondary">{o.weakestTopic}</b></> : "All topics"}</CardDescription>
          </CardHeader>
          <CardContent><TopicBars data={o.topics} weakest={o.weakestTopic} /></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Test by test</CardTitle>
            <CardDescription>Class average on each assessment</CardDescription>
          </CardHeader>
          <CardContent>
            <TestTrend data={tests.map((t, i) => ({ label: `${t.title.startsWith("Term") ? "T" : "Q"}${i + 1}`, title: `${t.title} · ${t.date}`, avg: Math.round(t.avg ?? 0) }))} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Roster</CardTitle>
          <CardDescription>{roster.length} students · sorted by average</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[...roster].sort((a, b) => (a.avgMark ?? 0) - (b.avgMark ?? 0)).map((r) => (
              <Link key={r.id} href={`/students/${r.id}`} className={cn("press flex items-center gap-2 border-2 border-border bg-card p-2 shadow-[var(--shadow-2xs)]", absent.has(r.id) && "bg-secondary/15")}>
                <span className="grid size-8 place-items-center border-2 border-border bg-primary font-mono text-xs font-bold text-primary-foreground">{gradeOf(r.avgMark)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{r.name}</span>
                  <span className="block font-mono text-[10px] text-muted-foreground">{pctText(r.avgMark)} · att {pctText(r.attendance)}{absent.has(r.id) && " · 🚫 missed last 3"}</span>
                </span>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
