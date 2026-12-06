import { createHmac, timingSafeEqual } from "node:crypto";

const HEADER_PATTERN = /^sha256=[0-9a-f]{64}$/;

export function verifySignature(
  rawBody: Uint8Array,
  header: string | null,
  appSecret: string,
): boolean {
  if (!header || !HEADER_PATTERN.test(header)) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody).digest();
  const given = Buffer.from(header.slice("sha256=".length), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
