/**
 * Seeds the database ONCE. Safe to run on every deploy (`--if-empty`).
 * Runs automatically when the app starts (see scripts/db-setup.ts).
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { eq, sql } from "drizzle-orm";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getDb, schema } from "../lib/db";

async function main() {
  const db = getDb();
  const onlyIfEmpty = process.argv.includes("--if-empty");
  const [seeded] = await db.select().from(schema.meta).where(eq(schema.meta.key, "seeded"));
  if (seeded && onlyIfEmpty) {
    console.log("✓ Database already seeded, skipping");
    return;
  }
  if (seeded && process.env.CONFIRM_WIPE !== "yes") {
    console.error(
      "\n✋ Refusing to seed: this database already has data, and seeding DELETES ALL OF IT.\n" +
        "   Your laptop and your live site share this database, so this would wipe your live app too.\n" +
        "   If you really want to start over: CONFIRM_WIPE=yes npm run db:reset\n"
    );
    process.exit(1);
  }

  const data = JSON.parse(readFileSync(join(process.cwd(), "seed/data.json"), "utf8"));
  const chunks = <T,>(arr: T[], n = 500) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

  await db.transaction(async (tx) => {
    for (const t of [schema.notes, schema.attendance, schema.marks, schema.assessments, schema.enrollments, schema.students, schema.classes]) {
      await tx.delete(t);
    }
    await tx.insert(schema.classes).values(data.classes);
    await tx.insert(schema.students).values(data.students);
    await tx.insert(schema.enrollments).values(data.enrollments);
    await tx.insert(schema.assessments).values(data.assessments);
    for (const c of chunks(data.marks as (typeof schema.marks.$inferInsert)[])) await tx.insert(schema.marks).values(c);
    for (const c of chunks(data.attendance as (typeof schema.attendance.$inferInsert)[])) await tx.insert(schema.attendance).values(c);
    await tx.insert(schema.notes).values(data.notes);
    // keep auto-increment IDs in sync after inserting explicit IDs
    for (const t of ["classes", "students", "assessments", "notes"]) {
      await tx.execute(sql.raw(`select setval(pg_get_serial_sequence('${t}', 'id'), coalesce((select max(id) from ${t}), 1))`));
    }
    await tx
      .insert(schema.meta)
      .values({ key: "seeded", value: new Date().toISOString() })
      .onConflictDoUpdate({ target: schema.meta.key, set: { value: new Date().toISOString() } });
  });
  console.log(`✓ Seeded ${data.students.length} students, ${data.marks.length} marks, ${data.attendance.length} attendance records`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("✗ Seeding failed:", err);
    process.exit(1);
  });
