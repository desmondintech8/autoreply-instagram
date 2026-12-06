import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "src/lib/db/schema.ts",
  out: "db/migrations",
  schemaFilter: ["autoreply"],
  migrations: { schema: "autoreply", table: "__migrations" },
  dbCredentials: { url: process.env.DATABASE_MIGRATION_URL ?? "" },
});
