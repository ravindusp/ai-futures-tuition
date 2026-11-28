import { Suspense } from "react";
import { StudentsTable, type Row } from "@/components/students/students-table";
import { facts, studentRow } from "@/lib/copilot-data";

export default async function StudentsPage() {
  const f = await facts();
  const rows: Row[] = [...f.studentById.values()]
    .map((s) => {
      const r = studentRow(f, s.id)!;
      const tracks = [...f.tracks.entries()].filter(([k]) => k.startsWith(`${s.id}:`)).map(([, t]) => t);
      const marks = tracks.flatMap((t) => t.marks).sort((a, b) => a.date.localeCompare(b.date));
      return {
        ...r,
        classes: tracks.map((t) => f.classById.get(t.classId)?.subject).join(", "),
        trend: marks.map((m) => Math.round(m.pct)),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const atRiskIds = [...new Set(f.outliers.filter((o) => o.severity === "high" && o.studentId && o.kind !== "suspicious_note").map((o) => o.studentId!))];

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <h2 className="text-3xl font-black tracking-tight">Students</h2>
        <p className="text-muted-foreground">Badges are computed from marks, attendance and fees. Try asking the copilot to filter this page for you.</p>
      </div>
      <Suspense>
        <StudentsTable rows={rows} atRiskIds={atRiskIds} />
      </Suspense>
    </div>
  );
}
