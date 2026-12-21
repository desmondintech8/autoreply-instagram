import { randomBytes } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { ENV_FILE, ensureEnvFile, writeEnvValues } from "./lib/env-file";
import { prompt } from "./lib/prompt";

const APP_ROLE = "autoreply_app";

function fail(message: string): never {
  console.error(`\n${message}`);
  process.exit(1);
}

function withSearch(url: URL, params: Record<string, string>): URL {
  const next = new URL(url);
  next.search = "";
  for (const [key, value] of Object.entries(params)) {
    next.searchParams.set(key, value);
  }
  return next;
}

async function connect(
  candidates: URL[],
): Promise<{ client: Client; url: URL }> {
  let lastError: unknown;
  for (const url of candidates) {
    const client = new Client({
      connectionString: url.toString(),
      connectionTimeoutMillis: 10000,
    });
    try {
      await client.connect();
      return { client, url };
    } catch (error) {
      lastError = error;
      await client.end().catch(() => {});
      if (!/certificate/i.test(String(error))) break;
    }
  }
  const message = lastError instanceof Error ? lastError.message : "";
  if (/password authentication failed/i.test(message)) {
    fail(
      "Supabase said the password is wrong. Use your database password (Project Settings, Database, Reset database password if you forgot it).",
    );
  }
  fail(`Could not connect to the database: ${message}`);
}

console.log(
  [
    "",
    "This sets up the database for autoreply-instagram.",
    "In Supabase, click Connect at the top of your project, choose Session pooler,",
    "copy the connection string and put your database password in place of [YOUR-PASSWORD].",
    "It is used once and is not saved anywhere.",
    "",
  ].join("\n"),
);

const raw = (
  process.env.DATABASE_MIGRATION_URL ??
  (await prompt("Paste the connection string (hidden): ", { hidden: true }))
).trim();

if (!raw) fail("No connection string given.");
if (raw.includes("[YOUR-PASSWORD]")) {
  fail("Replace [YOUR-PASSWORD] in the string with your database password.");
}

let admin: URL;
try {
  admin = new URL(raw);
} catch {
  fail(
    "That does not look like a connection string. It starts with postgresql://",
  );
}

const host = admin.hostname;
const adminUser = decodeURIComponent(admin.username);
const isSupabasePooler = host.endsWith(".pooler.supabase.com");

if (/^db\.[a-z0-9]+\.supabase\.co$/.test(host)) {
  fail(
    "That is the direct connection string. In Supabase, click Connect and copy the Session pooler string instead.",
  );
}

let appUser = APP_ROLE;
let adminCandidates: URL[];
let appPort = admin.port;

if (isSupabasePooler) {
  if (!adminUser.startsWith("postgres.")) {
    fail(
      "Expected the user in the string to look like postgres.<project-ref>.",
    );
  }
  appUser = `${APP_ROLE}.${adminUser.slice("postgres.".length)}`;
  admin.port = "5432";
  appPort = "6543";
  adminCandidates = [
    withSearch(admin, { sslmode: "require" }),
    withSearch(admin, { uselibpqcompat: "true", sslmode: "require" }),
  ];
} else {
  adminCandidates = [admin];
}

console.log("Connecting...");
const { client, url: workingUrl } = await connect(adminCandidates);

console.log("Creating tables in the autoreply schema...");
await migrate(drizzle(client), {
  migrationsFolder: "db/migrations",
  migrationsSchema: "autoreply",
  migrationsTable: "__migrations",
});

const appPassword = randomBytes(24).toString("hex");
await client.query(`ALTER ROLE ${APP_ROLE} WITH PASSWORD '${appPassword}'`);
await client.end();

const appUrl = new URL(workingUrl);
appUrl.username = encodeURIComponent(appUser);
appUrl.password = appPassword;
appUrl.port = appPort;

console.log("Checking the app can log in...");
const check = new Client({
  connectionString: appUrl.toString(),
  connectionTimeoutMillis: 10000,
});
let loginOk = false;
try {
  await check.connect();
  await check.query("select 1 from autoreply.rules limit 1");
  loginOk = true;
} catch (error) {
  console.error(
    `The app login did not work yet: ${error instanceof Error ? error.message : error}`,
  );
} finally {
  await check.end().catch(() => {});
}

ensureEnvFile();
writeEnvValues({ DATABASE_URL: appUrl.toString() });

console.log(
  loginOk
    ? `\nDone. The database is ready and DATABASE_URL is saved in ${ENV_FILE}.`
    : `\nThe tables are ready and DATABASE_URL is saved in ${ENV_FILE}, but the login check failed. Wait a minute and run npm run db:setup again.`,
);
console.log(
  "If you already put DATABASE_URL in Vercel, update it there and redeploy.",
);
