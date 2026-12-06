import { createHmac } from "node:crypto";

const HASH_HEX_CHARS = 32;

export function hashIp(ip: string, salt: string): string {
  return createHmac("sha256", salt)
    .update(ip, "utf8")
    .digest("hex")
    .slice(0, HASH_HEX_CHARS);
}
