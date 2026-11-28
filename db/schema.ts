import { boolean, date, integer, pgTable, primaryKey, serial, text, timestamp } from "drizzle-orm/pg-core";

export const classes = pgTable("classes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  level: text("level").notNull(), // "A/L" | "O/L"
  day: text("day").notNull(),
  time: text("time").notNull(),
  monthlyFee: integer("monthly_fee").notNull(),
});

export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  level: text("level").notNull(),
  school: text("school").notNull(),
  parentName: text("parent_name").notNull(),
  parentPhone: text("parent_phone").notNull(),
  joinedAt: date("joined_at").notNull(),
});

export const enrollments = pgTable(
  "enrollments",
  {
    studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    classId: integer("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.classId] })]
);

export const assessments = pgTable("assessments", {
  id: serial("id").primaryKey(),
  classId: integer("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  topic: text("topic").notNull(),
  date: date("date").notNull(),
  maxMarks: integer("max_marks").notNull(),
});

export const marks = pgTable(
  "marks",
  {
    assessmentId: integer("assessment_id").notNull().references(() => assessments.id, { onDelete: "cascade" }),
    studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    score: integer("score").notNull(),
  },
  (t) => [primaryKey({ columns: [t.assessmentId, t.studentId] })]
);

export const attendance = pgTable(
  "attendance",
  {
    classId: integer("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
    studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    present: boolean("present").notNull(),
  },
  (t) => [primaryKey({ columns: [t.classId, t.studentId, t.date] })]
);

export const notes = pgTable("notes", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  text: text("text").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Used by the seed script so it only seeds once.
export const meta = pgTable("meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
