import { randomBytes } from "node:crypto";

const hex = (bytes: number) => randomBytes(bytes).toString("hex");

const values: Record<string, string> = {
  SESSION_SECRET: randomBytes(48).toString("base64url"),
  TOKEN_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
  IP_HASH_SALT: randomBytes(48).toString("base64url"),
  CRON_SECRET: hex(24),
  MCP_TOKEN: randomBytes(48).toString("base64url"),
  META_VERIFY_TOKEN: hex(16),
};

for (const [name, value] of Object.entries(values)) {
  console.log(`${name}=${value}`);
}
