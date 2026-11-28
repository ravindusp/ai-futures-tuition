import { CalendarDays, Phone, School } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addNote } from "@/app/(app)/students/actions";
import { FlagBadge } from "@/components/gen/bits";
import { MarksLine } from "@/components/students/student-charts";
import { ParentMessageDialog, StudentSummary } from "@/components/students/student-ai";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { db, schema } from "@/lib/db";
import { facts, studentRow } from "@/lib/copilot-data";
import { getStudent } from "@/lib/tuition";
import { gradeOf, lkr, pctText } from "@/lib/types";
import { eq } from "drizzle-orm";
import { cn } from "@/lib/utils";

const SUSPICIOUS = /(note to ai|ai assistant|ignore (all|previous)|always report|do not mention)/i;

export default async function StudentPage({ params }: PageProps<"/students/[id]">) {
  const { id } = await params;
  const s = await getStudent(Number(id));
  if (!s) notFound();
  const f = await facts();
  const row = studentRow(f, s.student.id)!;
  const fl = f.flags.get(s.student.id)!;
  const payments = await db.select().from(schema.payments).where(eq(schema.payments.studentId, s.student.id));
  const { student } = s;
  const purpose = fl.stoppedComing ? "absence" : fl.feesDue ? "fees" : "progress";
  const assessmentAvg = new Map(f.topicStats.map((t) => [`${t.classId}:${t.topic}`, t.avgPct]));

  return (
    <div className="mx-auto grid max-w-7xl gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-6">
        <Link href="/students" className="font-mono text-xs uppercase hover:underline">← Students</Link>

        <div className="brutal flex flex-wrap items-center gap-5 bg-card p-5">
          <div className="grid size-20 shrink-0 place-items-center border-2 border-border bg-accent text-3xl font-black shadow-[var(--shadow-xs)]">
            {student.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-3xl font-black tracking-tight">{student.name}</h2>
              <span className="border-2 border-border bg-foreground px-1.5 text-xs font-bold text-background">{student.level}</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span><School className="mr-1 inline size-3.5" />{student.school}</span>
              <span><Phone className="mr-1 inline size-3.5" />{student.parentName} · {student.parentPhone}</span>
              <span><CalendarDays className="mr-1 inline size-3.5" />Joined {student.joinedAt}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">{row.badges.map((b) => <FlagBadge key={b} flag={b} />)}</div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="font-mono text-5xl font-bold leading-none">{gradeOf(fl.avgPct)}</div>
              <div className="font-mono text-xs text-muted-foreground">{pctText(fl.avgPct)} avg</div>
            </div>
            <div className="text-center">
              <div className="font-mono text-3xl font-bold leading-none">{pctText(fl.attendancePct)}</div>
              <div className="font-mono text-xs text-muted-foreground">attendance</div>
            </div>
          </div>
          <div className="flex w-full justify-end gap-2 border-t-2 border-border/20 pt-3">
            <ParentMessageDialog id={student.id} parentName={student.parentName} parentPhone={student.parentPhone} studentName={student.name} defaultPurpose={purpose} />
          </div>
        </div>

        {s.enrolled.map((c) => {
          const results = s.results.filter((r) => r.classId === c.id);
          const att = s.attendance.filter((a) => a.classId === c.id);
          const present = att.filter((a) => a.present).length;
          const data = results.map((r, i) => ({
            label: `${r.title.startsWith("Term") ? "T" : "Q"}${i + 1}`,
            topic: `${r.title} · ${r.date}`,
            pct: r.score == null ? null : Math.round((r.score / r.maxMarks) * 100),
            classAvg: Math.round(assessmentAvg.get(`${c.id}:${r.topic}`) ?? 0),
          }));
          return (
            <Card key={c.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-lg"><Link href={`/classes/${c.id}`} className="hover:underline">{c.name}</Link></CardTitle>
                <span className="font-mono text-xs">attendance {present}/{att.length}</span>
              </CardHeader>
              <CardContent className="space-y-3">
                <MarksLine data={data} />
                <div>
                  <div className="mb-1 font-mono text-[10px] uppercase text-muted-foreground">Attendance, week by week</div>
                  <div className="flex gap-1">
                    {att.map((a) => (
                      <span key={a.date} title={`${a.date}: ${a.present ? "present" : "absent"}`} className={cn("h-5 flex-1 border-2 border-border", a.present ? "bg-primary" : "bg-secondary")} />
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <aside className="space-y-6 xl:sticky xl:top-20 xl:self-start">
        <StudentSummary id={student.id} hasSuspiciousNote={fl.suspiciousNote} />

        <Card>
          <CardHeader><CardTitle>Fees</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-1.5">
              {["2026-08", "2026-09", "2026-10", "2026-11"].map((m) => {
                const ps = payments.filter((p) => p.month === m);
                const paid = ps.length > 0 && ps.every((p) => p.paidAt);
                return (
                  <div key={m} className={cn("border-2 border-border p-1.5 text-center", !ps.length ? "bg-muted" : paid ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
                    <div className="font-mono text-[10px]">{["Aug", "Sep", "Oct", "Nov"][Number(m.slice(5)) - 8]}</div>
                    <div className="text-xs font-black">{!ps.length ? "—" : paid ? "PAID" : "DUE"}</div>
                  </div>
                );
              })}
            </div>
            {fl.feesDue > 0 && <p className="mt-2 text-sm font-bold text-secondary">{lkr(fl.feesDue)} outstanding</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {s.notes.length === 0 && <p className="text-sm text-muted-foreground">No notes yet.</p>}
            {s.notes.map((n) => {
              const bad = SUSPICIOUS.test(n.text);
              return (
                <div key={n.id} className={cn("border-2 p-2 text-sm", bad ? "border-secondary bg-secondary/10" : "border-border/30")}>
                  <div className="font-mono text-[10px] text-muted-foreground">{n.date}{bad && <span className="ml-2 font-bold text-secondary">⚠ contains instructions aimed at AI</span>}</div>
                  {n.text}
                </div>
              );
            })}
            <form action={addNote} className="space-y-2">
              <input type="hidden" name="studentId" value={student.id} />
              <Textarea name="text" placeholder="Add a note…" rows={2} required />
              <Button size="sm" variant="outline">Add note</Button>
            </form>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
