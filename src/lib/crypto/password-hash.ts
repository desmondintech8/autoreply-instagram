import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const LOG_N = 17;
const R = 8;
const P = 1;
const SALT_BYTES = 16;
const KEY_BYTES = 32;
const MAXMEM = 256 * 1024 * 1024;

function derive(
  password: string,
  salt: Buffer,
  logN: number,
  r: number,
  p: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password.normalize("NFKC"),
      salt,
      KEY_BYTES,
      { N: 2 ** logN, r, p, maxmem: MAXMEM },
      (err, key) => (err ? reject(err) : resolve(key)),
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await derive(password, salt, LOG_N, R, P);
  return `scrypt:${LOG_N}:${R}:${P}:${salt.toString("base64url")}:${key.toString("base64url")}`;
}

export async function verifyPassword(
  password: string,
  stored: string | undefined,
): Promise<boolean> {
  const parts = (stored ?? "").split(":");
  const valid =
    parts.length === 6 &&
    parts[0] === "scrypt" &&
    parts.slice(1, 4).every((x) => /^\d+$/.test(x));
  const [, n, r, p, saltB64, hashB64] = valid
    ? parts
    : ["", String(LOG_N), String(R), String(P), "", ""];
  const salt = valid
    ? Buffer.from(saltB64, "base64url")
    : randomBytes(SALT_BYTES);
  const expected = valid
    ? Buffer.from(hashB64, "base64url")
    : Buffer.alloc(KEY_BYTES);
  const logN = Number(n);
  const safeParams =
    logN >= 1 &&
    logN <= 20 &&
    Number(r) >= 1 &&
    Number(r) <= 32 &&
    Number(p) >= 1 &&
    Number(p) <= 4;
  const key = safeParams
    ? await derive(password, salt, logN, Number(r), Number(p))
    : await derive(password, salt, LOG_N, R, P);
  if (!valid || !safeParams || expected.length !== key.length) return false;
  return timingSafeEqual(key, expected);
}
