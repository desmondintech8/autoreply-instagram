import { z } from "zod";

const blankToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(blankToUndefined, schema.optional());

const timezones = new Set<string>(Intl.supportedValuesOf("timeZone"));

const schema = z.object({
  APP_URL: z
    .url({ protocol: /^https?$/ })
    .refine((v) => !v.endsWith("/"), "no trailing slash"),
  DATABASE_URL: z.string().min(1),
  DATABASE_MIGRATION_URL: optional(z.string().min(1)),
  META_APP_ID: optional(z.string().min(1)),
  META_APP_SECRET: z.string().min(1),
  META_VERIFY_TOKEN: z.string().min(1),
  OWNER_USERNAME: z.string().min(1),
  OWNER_PASSWORD_HASH: z
    .string()
    .regex(
      /^scrypt:\d+:\d+:\d+:[A-Za-z0-9_-]+:[A-Za-z0-9_-]+$/,
      "invalid format",
    ),
  SESSION_SECRET: z.string().min(32),
  TOKEN_ENCRYPTION_KEY: z
    .string()
    .refine(
      (v) => Buffer.from(v, "base64").length === 32,
      "must be base64 of 32 bytes",
    ),
  IP_HASH_SALT: z.string().min(32),
  CRON_SECRET: z.string().regex(/^[A-Za-z0-9]+$/, "letters and digits only"),
  OWNER_TIMEZONE: z.preprocess(
    blankToUndefined,
    z
      .string()
      .refine((v) => timezones.has(v), "unknown IANA timezone")
      .default("Asia/Singapore"),
  ),
  MCP_TOKEN: optional(z.string().min(32)),
  VAPID_PUBLIC_KEY: optional(z.string().min(1)),
  VAPID_PRIVATE_KEY: optional(z.string().min(1)),
  VAPID_SUBJECT: optional(
    z.string().regex(/^(mailto:|https:\/\/)/, "mailto: or https: URL"),
  ),
  META_API_BASE_URL: optional(z.url({ protocol: /^https?$/ })),
  TEST_DATABASE_URL: optional(z.string().min(1)),
});

export type Env = z.infer<typeof schema>;

export type SetupError = { name: string; problem: "missing" | "malformed" };

let cached: Env | undefined;

function validate(source: NodeJS.ProcessEnv) {
  const result = schema.safeParse(source);
  if (!result.success)
    return { env: undefined, errors: toSetupErrors(result.error, source) };
  if (result.data.META_API_BASE_URL && source.VERCEL_ENV === "production") {
    return {
      env: undefined,
      errors: [{ name: "META_API_BASE_URL", problem: "malformed" as const }],
    };
  }
  return { env: result.data, errors: [] as SetupError[] };
}

function toSetupErrors(
  error: z.ZodError,
  source: NodeJS.ProcessEnv,
): SetupError[] {
  const seen = new Map<string, SetupError>();
  for (const issue of error.issues) {
    const name = String(issue.path[0] ?? "unknown");
    if (seen.has(name)) continue;
    const absent = source[name] === undefined || source[name] === "";
    seen.set(name, { name, problem: absent ? "missing" : "malformed" });
  }
  return [...seen.values()];
}

export function getSetupErrors(
  source: NodeJS.ProcessEnv = process.env,
): SetupError[] {
  return validate(source).errors;
}

export function getEnv(): Env {
  if (cached) return cached;
  const { env, errors } = validate(process.env);
  if (!env) {
    throw new Error(
      `Invalid environment: ${errors.map((e) => `${e.name} (${e.problem})`).join(", ")}`,
    );
  }
  cached = env;
  return env;
}
