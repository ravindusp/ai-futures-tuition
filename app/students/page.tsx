import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listStudents } from "@/lib/tuition";

export default async function StudentsPage({ searchParams }: PageProps<"/students">) {
  const { q } = (await searchParams) as { q?: string };
  const rows = await listStudents(q?.trim());
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="text-2xl font-semibold">Students</h1>
      <form className="flex gap-2">
        <Input name="q" defaultValue={q} placeholder="Search by name" />
        <Button type="submit" variant="secondary">Search</Button>
      </form>
      <div className="rounded-lg border bg-background">
        <Table>
          <TableHeader>
            <TableRow><TableHead>Name</TableHead><TableHead>Level</TableHead><TableHead className="hidden md:table-cell">School</TableHead><TableHead className="hidden sm:table-cell">Classes</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((s) => (
              <TableRow key={s.id}>
                <TableCell><Link href={`/students/${s.id}`} className="font-medium hover:underline">{s.name}</Link></TableCell>
                <TableCell><Badge variant="secondary">{s.level}</Badge></TableCell>
                <TableCell className="hidden md:table-cell text-muted-foreground">{s.school}</TableCell>
                <TableCell className="hidden sm:table-cell text-muted-foreground">{s.classes}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
