import { z } from "zod";

const blankToUndefined = (v: unknown) =>
  typeof v === "string" && v.trim() === "" ? undefined : v;
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(blankToUndefined, schema.optional());

const timezones = new Set<string>(Intl.supportedValuesOf("timeZone"));

const authShape = {
  OWNER_USERNAME: z.string().min(1),
  OWNER_PASSWORD_HASH: z
    .string()
    .regex(
      /^scrypt:\d+:\d+:\d+:[A-Za-z0-9_-]+:[A-Za-z0-9_-]+$/,
      "invalid format",
    ),
  SESSION_SECRET: z.string().min(32),
};

const authSchema = z.object(authShape);

const coreSchema = z.object({
  APP_URL: z
    .url({ protocol: /^https?$/ })
    .refine((v) => !v.endsWith("/"), "no trailing slash"),
  DATABASE_URL: z.string().min(1),
  DATABASE_MIGRATION_URL: optional(z.string().min(1)),
  META_APP_ID: optional(z.string().min(1)),
  META_APP_SECRET: z.string().min(1),
  META_VERIFY_TOKEN: z.string().min(1),
  TOKEN_ENCRYPTION_KEY: z
    .string()
    .refine(
      (v) => Buffer.from(v, "base64").length === 32,
      "must be base64 of 32 bytes",
    ),
  IP_HASH_SALT: z.string().min(32),
  CRON_SECRET: z
    .string()
    .min(32)
    .regex(/^[A-Za-z0-9]+$/, "letters and digits only"),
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

export type CoreEnv = z.infer<typeof coreSchema>;
export type AuthEnv = z.infer<typeof authSchema>;
export type Env = CoreEnv & AuthEnv;

export type SetupError = { name: string; problem: "missing" | "malformed" };

let cachedCore: CoreEnv | undefined;
let cachedAuth: AuthEnv | undefined;
let cachedEnv: Env | undefined;

function validateCore(source: NodeJS.ProcessEnv) {
  const result = coreSchema.safeParse(source);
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

function validateAuth(source: NodeJS.ProcessEnv) {
  const result = authSchema.safeParse(source);
  if (!result.success)
    return { env: undefined, errors: toSetupErrors(result.error, source) };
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

function describe(errors: SetupError[]) {
  return `Invalid environment: ${errors.map((e) => `${e.name} (${e.problem})`).join(", ")}`;
}

export function getSetupErrors(
  source: NodeJS.ProcessEnv = process.env,
): SetupError[] {
  return [...validateCore(source).errors, ...validateAuth(source).errors];
}

export function getCoreEnv(): CoreEnv {
  if (cachedCore) return cachedCore;
  const { env, errors } = validateCore(process.env);
  if (!env) throw new Error(describe(errors));
  cachedCore = env;
  return env;
}

export function getAuthEnv(): AuthEnv {
  if (cachedAuth) return cachedAuth;
  const { env, errors } = validateAuth(process.env);
  if (!env) throw new Error(describe(errors));
  cachedAuth = env;
  return env;
}

// Core values are validated on call; owner-login keys validate on first read.
export function getEnv(): Env {
  if (cachedEnv) return cachedEnv;
  const merged = { ...getCoreEnv() } as Env;
  for (const key of Object.keys(authShape) as (keyof AuthEnv)[]) {
    Object.defineProperty(merged, key, {
      enumerable: true,
      get: () => getAuthEnv()[key],
    });
  }
  cachedEnv = merged;
  return merged;
}
