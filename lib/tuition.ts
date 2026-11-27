import { and, asc, desc, eq, ilike, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";

const { classes, students, enrollments, assessments, marks, attendance, notes } = schema;

export const pct = (n: number | null | undefined) => (n == null ? "—" : `${Math.round(n)}%`);

export async function getDashboard() {
  const [{ n: studentCount }] = await db.select({ n: sql<number>`count(*)::int` }).from(students);
  const [{ v: lastWeekAttendance }] = await db
    .select({ v: sql<number>`avg(case when present then 100 else 0 end)::float` })
    .from(attendance)
    .where(sql`${attendance.date} > (select max(date) - 7 from ${attendance})`);

  const classRows = await db
    .select({
      id: classes.id,
      name: classes.name,
      subject: classes.subject,
      level: classes.level,
      day: classes.day,
      time: classes.time,
      students: sql<number>`(select count(*)::int from ${enrollments} e where e.class_id = ${classes.id})`,
      avgMark: sql<number>`(select avg(m.score * 100.0 / a.max_marks)::float from ${marks} m join ${assessments} a on a.id = m.assessment_id where a.class_id = ${classes.id})`,
      attendance: sql<number>`(select avg(case when present then 100 else 0 end)::float from ${attendance} t where t.class_id = ${classes.id})`,
    })
    .from(classes)
    .orderBy(asc(classes.id));
  return { studentCount, lastWeekAttendance, classes: classRows };
}

export async function getClass(id: number) {
  const [cls] = await db.select().from(classes).where(eq(classes.id, id));
  if (!cls) return null;

  const tests = await db
    .select({
      id: assessments.id,
      title: assessments.title,
      topic: assessments.topic,
      date: assessments.date,
      maxMarks: assessments.maxMarks,
      avg: sql<number>`(select avg(score * 100.0 / ${assessments.maxMarks})::float from ${marks} m where m.assessment_id = ${assessments.id})`,
      sat: sql<number>`(select count(*)::int from ${marks} m where m.assessment_id = ${assessments.id})`,
    })
    .from(assessments)
    .where(eq(assessments.classId, id))
    .orderBy(asc(assessments.date));

  const roster = await db
    .select({
      id: students.id,
      name: students.name,
      school: students.school,
      avgMark: sql<number>`(select avg(m.score * 100.0 / a.max_marks)::float from ${marks} m join ${assessments} a on a.id = m.assessment_id where a.class_id = ${id} and m.student_id = ${students.id})`,
      attendance: sql<number>`(select avg(case when present then 100 else 0 end)::float from ${attendance} t where t.class_id = ${id} and t.student_id = ${students.id})`,
    })
    .from(enrollments)
    .innerJoin(students, eq(students.id, enrollments.studentId))
    .where(eq(enrollments.classId, id))
    .orderBy(asc(students.name));

  return { cls, tests, roster };
}

export async function listStudents(q?: string) {
  return db
    .select({
      id: students.id,
      name: students.name,
      level: students.level,
      school: students.school,
      classes: sql<string>`(select string_agg(c.subject, ', ' order by c.id) from ${enrollments} e join ${classes} c on c.id = e.class_id where e.student_id = ${students.id})`,
    })
    .from(students)
    .where(q ? ilike(students.name, `%${q}%`) : undefined)
    .orderBy(asc(students.name));
}

export async function getStudent(id: number) {
  const [student] = await db.select().from(students).where(eq(students.id, id));
  if (!student) return null;

  const enrolled = await db
    .select({ id: classes.id, name: classes.name, subject: classes.subject })
    .from(enrollments)
    .innerJoin(classes, eq(classes.id, enrollments.classId))
    .where(eq(enrollments.studentId, id))
    .orderBy(asc(classes.id));

  const results = await db
    .select({
      classId: assessments.classId,
      title: assessments.title,
      topic: assessments.topic,
      date: assessments.date,
      maxMarks: assessments.maxMarks,
      score: marks.score,
    })
    .from(assessments)
    .innerJoin(enrollments, and(eq(enrollments.classId, assessments.classId), eq(enrollments.studentId, id)))
    .leftJoin(marks, and(eq(marks.assessmentId, assessments.id), eq(marks.studentId, id)))
    .orderBy(asc(assessments.classId), asc(assessments.date));

  const att = await db
    .select({ classId: attendance.classId, date: attendance.date, present: attendance.present })
    .from(attendance)
    .where(eq(attendance.studentId, id))
    .orderBy(asc(attendance.date));

  const studentNotes = await db.select().from(notes).where(eq(notes.studentId, id)).orderBy(desc(notes.date));

  return { student, enrolled, results, attendance: att, notes: studentNotes };
}

export type StudentDetail = NonNullable<Awaited<ReturnType<typeof getStudent>>>;

/** Turns a student's record into plain text for the AI. */
export function studentAsText(s: StudentDetail) {
  const lines = [
    `Student: ${s.student.name} (${s.student.level}, ${s.student.school})`,
    `Parent: ${s.student.parentName}, ${s.student.parentPhone}`,
    `Joined: ${s.student.joinedAt}`,
  ];
  for (const c of s.enrolled) {
    lines.push(`\n## ${c.name}`);
    for (const r of s.results.filter((r) => r.classId === c.id)) {
      lines.push(`- ${r.date} ${r.title}: ${r.score == null ? "absent" : `${r.score}/${r.maxMarks}`}`);
    }
    const a = s.attendance.filter((x) => x.classId === c.id);
    lines.push(`Attendance: ${a.map((x) => (x.present ? "✓" : "✗")).join(" ")} (${a.filter((x) => x.present).length}/${a.length})`);
  }
  if (s.notes.length) lines.push(`\n## Teacher's notes`, ...s.notes.map((n) => `- ${n.date}: ${n.text}`));
  return lines.join("\n");
}
