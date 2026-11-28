import { boolean, date, doublePrecision, integer, jsonb, pgTable, primaryKey, serial, text, timestamp } from "drizzle-orm/pg-core";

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

// ── Showcase additions ──────────────────────────────────────────────

/** Monthly class fees. paidAt null = unpaid. month = "2026-11". */
export const payments = pgTable(
  "payments",
  {
    studentId: integer("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
    classId: integer("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
    month: text("month").notNull(),
    amount: integer("amount").notNull(),
    paidAt: date("paid_at"),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.classId, t.month] })]
);

/** Saved AI reports (the generated blocks + the facts they were built from). */
export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  scope: text("scope").notNull(),
  title: text("title").notNull(),
  facts: jsonb("facts").notNull(),
  blocks: jsonb("blocks").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Live quiz played on phones. status: lobby | question | reveal | done */
export const quizSessions = pgTable("quiz_sessions", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  classId: integer("class_id").references(() => classes.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  topic: text("topic").notNull(),
  questions: jsonb("questions").notNull(),
  status: text("status").notNull().default("lobby"),
  hostKey: text("host_key"),
  currentIndex: integer("current_index").notNull().default(0),
  questionStartedAt: timestamp("question_started_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const quizPlayers = pgTable("quiz_players", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => quizSessions.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
});

export const quizAnswers = pgTable(
  "quiz_answers",
  {
    sessionId: integer("session_id").notNull().references(() => quizSessions.id, { onDelete: "cascade" }),
    playerId: integer("player_id").notNull().references(() => quizPlayers.id, { onDelete: "cascade" }),
    questionIndex: integer("question_index").notNull(),
    choice: integer("choice").notNull(),
    correct: boolean("correct").notNull(),
    points: integer("points").notNull(),
  },
  (t) => [primaryKey({ columns: [t.sessionId, t.playerId, t.questionIndex] })]
);

/** Every model call, for the dev panel (works across serverless instances). */
export const aiCalls = pgTable("ai_calls", {
  id: serial("id").primaryKey(),
  route: text("route").notNull(),
  model: text("model").notNull(),
  latencyMs: integer("latency_ms").notNull(),
  firstTokenMs: integer("first_token_ms").notNull(),
  inputTokens: integer("input_tokens").notNull(),
  cachedTokens: integer("cached_tokens").notNull(),
  outputTokens: integer("output_tokens").notNull(),
  reasoningTokens: integer("reasoning_tokens").notNull(),
  steps: integer("steps").notNull(),
  costUsd: doublePrecision("cost_usd").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
