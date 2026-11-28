/**
 * Runs at container start (see Dockerfile): applies migrations, then seeds once.
 * If there's no database yet, it skips (with a warning) so the deploy still succeeds.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { execSync } from "node:child_process";

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) {
    console.warn(
      "\n⚠️  No DATABASE_URL: skipping migrations and seed.\n" +
        "   Live site: click Deploy on the AI Futures Lab Hub. Locally: paste the step 3 block into .env.local.\n"
    );
    return;
  }
  const sql = postgres(url, { max: 1 });
  await migrate(drizzle({ client: sql }), { migrationsFolder: "./drizzle" });
  await sql.end();
  console.log("✓ Migrations applied");
  execSync("tsx seed/seed.ts --if-empty", { stdio: "inherit" });
}

main().catch((err) => {
  console.error("✗ Database setup failed:", err);
  process.exit(1);
});
