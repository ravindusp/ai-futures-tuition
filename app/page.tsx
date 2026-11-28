import Link from "next/link";
import { AiBriefing, AttendanceChart, AttentionList, ClassMarksChart, FeeChart, Kpi } from "@/components/dashboard/widgets";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { facts } from "@/lib/copilot-data";
import { lkr } from "@/lib/types";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DAY_COLORS = ["bg-primary text-primary-foreground", "bg-secondary text-secondary-foreground", "bg-accent text-accent-foreground", "bg-chart-5", "bg-chart-4 text-white"];

export default async function Dashboard() {
  const f = await facts();
  const k = f.kpis;
  const hour = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Colombo" }));
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const attention = f.outliers.filter((o) => o.severity !== "low").slice(0, 7);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Data up to {f.asOf}</p>
          <h2 className="text-3xl font-black tracking-tight md:text-4xl">
            {greeting}, Sir <span className="inline-block origin-[70%_70%] animate-[wave_2s_ease-in-out_1]">👋</span>
          </h2>
          <p className="text-muted-foreground">
            {k.atRisk} students need attention and {lkr(k.expectedThisMonth - k.collectedThisMonth)} in fees is still due this month.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi index={0} label="Students" value={k.students} sub="across 5 classes" tone="primary" />
        <Kpi index={1} label="Attendance · last week" value={k.attendanceLastWeek} format="pct" delta={k.attendanceDelta} sub="vs week before" />
        <Kpi index={2} label="Fees collected · Nov" value={k.collectedThisMonth} format="lkr" sub={`of ${lkr(k.expectedThisMonth)}`} tone="accent" />
        <Kpi index={3} label="At risk" value={k.atRisk} sub="falling marks or stopped coming" tone="secondary" />
      </div>

      <AiBriefing />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Attendance trend</CardTitle>
            <CardDescription>Weekly, all classes</CardDescription>
          </CardHeader>
          <CardContent>
            <AttendanceChart data={f.weeklyAttendance} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Needs attention</CardTitle>
            <CardDescription>Found by the analytics engine, explained by AI</CardDescription>
          </CardHeader>
          <CardContent>
            <AttentionList items={attention} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Classes</CardTitle>
            <CardDescription>Average mark vs attendance</CardDescription>
          </CardHeader>
          <CardContent>
            <ClassMarksChart data={f.classSummary} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Fee collection</CardTitle>
            <CardDescription>Collected vs outstanding (LKR)</CardDescription>
          </CardHeader>
          <CardContent>
            <FeeChart data={f.feeByMonth} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>This week</CardTitle>
            <CardDescription>Class schedule</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {DAYS.map((d) => {
              const cs = f.classSummary.filter((c) => c.day === d);
              if (!cs.length) return null;
              return (
                <div key={d} className="grid grid-cols-[44px_1fr] items-start gap-2">
                  <div className="pt-1.5 font-mono text-xs font-bold uppercase">{d.slice(0, 3)}</div>
                  <div className="space-y-1.5">
                    {cs.map((c) => (
                      <Link key={c.id} href={`/classes/${c.id}`} className={`press flex items-center justify-between border-2 border-border px-2 py-1.5 text-xs shadow-[var(--shadow-2xs)] ${DAY_COLORS[(c.id - 1) % DAY_COLORS.length]}`}>
                        <span className="font-bold">{c.name.replace(/ 20\d\d$/, "")}</span>
                        <span className="font-mono">{c.time.split("–")[0].trim()}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
