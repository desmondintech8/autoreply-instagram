import { drizzle } from "drizzle-orm/node-postgres";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { getEnv } from "@/lib/env";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { autoreplyPool?: Pool };

function createPool(): Pool {
  return new Pool({
    connectionString: getEnv().DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 5000,
    query_timeout: 10000,
  });
}

const pool = globalForDb.autoreplyPool ?? createPool();
globalForDb.autoreplyPool = pool;
attachDatabasePool(pool);

export const db = drizzle(pool, { schema });
export type Db = typeof db;
