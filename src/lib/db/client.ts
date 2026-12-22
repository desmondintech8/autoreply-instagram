import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getEnv } from "@/lib/env";
import { logDbFailure } from "./failure";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  autoreplyPool?: Pool;
  autoreplyDb?: Db;
};

function createPool(): Pool {
  const pool = new Pool({
    connectionString: getEnv().DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 5000,
    query_timeout: 10000,
  });
  pool.on("error", (error) => logDbFailure("idle connection", error));
  return pool;
}

function getDb(): Db {
  if (globalForDb.autoreplyDb) return globalForDb.autoreplyDb;
  const pool = globalForDb.autoreplyPool ?? createPool();
  globalForDb.autoreplyPool = pool;
  attachDatabasePool(pool);
  globalForDb.autoreplyDb = drizzle(pool, { schema });
  return globalForDb.autoreplyDb;
}

export const db = new Proxy({} as Db, {
  get(_target, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
