import Link from "next/link";
import { notFound } from "next/navigation";
import { addNote } from "@/app/students/actions";
import { SummarizeStudent } from "@/components/app/summarize-student";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { getStudent, pct } from "@/lib/tuition";

export default async function StudentPage({ params }: PageProps<"/students/[id]">) {
  const { id } = await params;
  const s = await getStudent(Number(id));
  if (!s) notFound();
  const { student } = s;

  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-6">
        <Link href="/students" className="text-sm text-muted-foreground hover:underline">← Students</Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold">{student.name}</h1>
            <Badge variant="secondary">{student.level}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {student.school} · Parent: {student.parentName} ({student.parentPhone}) · Joined {student.joinedAt}
          </p>
        </div>

        {s.enrolled.map((c) => {
          const results = s.results.filter((r) => r.classId === c.id);
          const att = s.attendance.filter((a) => a.classId === c.id);
          const present = att.filter((a) => a.present).length;
          return (
            <Card key={c.id}>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                  <Link href={`/classes/${c.id}`} className="hover:underline">{c.name}</Link>
                  <span className="text-sm font-normal text-muted-foreground">Attendance {present}/{att.length} ({pct((present / Math.max(att.length, 1)) * 100)})</span>
                </CardTitle>
                <div className="flex gap-1">
                  {att.map((a) => (
                    <span key={a.date} title={a.date} className={`h-2 flex-1 rounded-sm ${a.present ? "bg-emerald-500" : "bg-red-400"}`} />
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow><TableHead>Date</TableHead><TableHead>Assessment</TableHead><TableHead className="text-right">Mark</TableHead></TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.map((r) => (
                      <TableRow key={r.title}>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{r.date}</TableCell>
                        <TableCell>{r.title}</TableCell>
                        <TableCell className="text-right">{r.score == null ? <span className="text-muted-foreground">absent</span> : `${r.score} / ${r.maxMarks}`}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          );
        })}

        <Card>
          <CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {s.notes.length === 0 && <p className="text-sm text-muted-foreground">No notes yet.</p>}
            {s.notes.map((n) => (
              <div key={n.id} className="text-sm">
                <span className="text-muted-foreground">{n.date}</span> · {n.text}
              </div>
            ))}
            <form action={addNote} className="space-y-2">
              <input type="hidden" name="studentId" value={student.id} />
              <Textarea name="text" placeholder="Add a note…" rows={2} required />
              <Button size="sm" variant="secondary">Add note</Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <SummarizeStudent id={student.id} />
      </aside>
    </div>
  );
}
