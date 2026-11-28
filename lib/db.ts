import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";

// Plain Postgres. Works on Neon, Supabase, Coolify, anywhere: just change DATABASE_URL.

type DB = PostgresJsDatabase<typeof schema>;
const globalForDb = globalThis as unknown as { db?: DB };

export function getDb(): DB {
  if (globalForDb.db) return globalForDb.db;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is missing. On Vercel: Storage → Create → Neon → connect it to this project, then Redeploy. Locally: copy it from Vercel → Storage → your Neon database → .env.local tab → Copy Snippet, and paste it into .env.local."
    );
  }
  // prepare:false keeps it compatible with connection poolers (Neon, Supabase, PgBouncer)
  const sql = postgres(url, { prepare: false, max: 5 });
  globalForDb.db = drizzle({ client: sql, schema });
  return globalForDb.db;
}

/** `db.select()...` — connects lazily on first use. */
export const db = new Proxy({} as DB, {
  get(_t, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { schema };
