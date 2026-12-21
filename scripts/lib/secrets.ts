import { randomBytes } from "node:crypto";

const hex = (bytes: number) => randomBytes(bytes).toString("hex");

export function generateSecrets(): Record<string, string> {
  return {
    SESSION_SECRET: randomBytes(48).toString("base64url"),
    TOKEN_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
    IP_HASH_SALT: randomBytes(48).toString("base64url"),
    CRON_SECRET: hex(24),
    MCP_TOKEN: randomBytes(48).toString("base64url"),
    META_VERIFY_TOKEN: hex(16),
  };
}
