import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

type Database = ReturnType<typeof drizzle>;

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __arenaNextJsPostgresqlDb?: Database;
};

/**
 * Initialize PostgreSQL on first request, not while Next.js collects route data.
 * This lets CI/Vercel build the app without database credentials while keeping
 * the saved-experiment and health endpoints dependent on DATABASE_URL at runtime.
 */
export function getDb(): Database {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to use persistent storage.");
  }

  const pool =
    globalForDb.__arenaNextJsPostgresqlPool ??
    new Pool({ connectionString });
  globalForDb.__arenaNextJsPostgresqlPool = pool;

  const db = globalForDb.__arenaNextJsPostgresqlDb ?? drizzle(pool);
  globalForDb.__arenaNextJsPostgresqlDb = db;
  return db;
}
