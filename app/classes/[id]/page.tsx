import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getClass, pct } from "@/lib/tuition";

export default async function ClassPage({ params }: PageProps<"/classes/[id]">) {
  const { id } = await params;
  const data = await getClass(Number(id));
  if (!data) notFound();
  const { cls, tests, roster } = data;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/" className="text-sm text-muted-foreground hover:underline">← Dashboard</Link>
      <div>
        <h1 className="text-2xl font-semibold">{cls.name}</h1>
        <p className="text-sm text-muted-foreground">{cls.day} · {cls.time} · Rs. {cls.monthlyFee.toLocaleString()} / month · {roster.length} students</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Assessments</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>Date</TableHead><TableHead>Assessment</TableHead><TableHead className="text-right">Sat</TableHead><TableHead className="text-right">Class avg</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {tests.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{t.date}</TableCell>
                  <TableCell>{t.title} <span className="text-xs text-muted-foreground">/ {t.maxMarks}</span></TableCell>
                  <TableCell className="text-right">{t.sat}</TableCell>
                  <TableCell className="text-right">{pct(t.avg)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Students</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>Name</TableHead><TableHead className="hidden sm:table-cell">School</TableHead><TableHead className="text-right">Avg mark</TableHead><TableHead className="text-right">Attendance</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {roster.map((s) => (
                <TableRow key={s.id}>
                  <TableCell><Link href={`/students/${s.id}`} className="font-medium hover:underline">{s.name}</Link></TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">{s.school}</TableCell>
                  <TableCell className="text-right">{pct(s.avgMark)}</TableCell>
                  <TableCell className="text-right">{pct(s.attendance)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
