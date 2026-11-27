import Link from "next/link";
import { CalendarCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDashboard, pct } from "@/lib/tuition";

export default async function Dashboard() {
  const d = await getDashboard();
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">All the data is here. Spotting who needs help is still up to Sir.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={<Users className="size-4" />} label="Students" value={String(d.studentCount)} />
        <Stat icon={<CalendarCheck className="size-4" />} label="Attendance (last week)" value={pct(d.lastWeekAttendance)} />
        <Stat label="Classes" value={String(d.classes.length)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {d.classes.map((c) => (
          <Link key={c.id} href={`/classes/${c.id}`}>
            <Card className="h-full transition hover:shadow-md">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle>{c.name}</CardTitle>
                  <Badge variant="secondary">{c.level}</Badge>
                </div>
                <CardDescription>{c.day} · {c.time}</CardDescription>
              </CardHeader>
              <CardContent className="flex gap-6 text-sm">
                <span><strong>{c.students}</strong> students</span>
                <span>Avg mark <strong>{pct(c.avgMark)}</strong></span>
                <span>Attendance <strong>{pct(c.attendance)}</strong></span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription className="flex items-center gap-2">{icon}{label}</CardDescription>
        <CardTitle className="text-3xl">{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}
