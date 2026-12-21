import {
  chmodSync,
  copyFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from "node:fs";

export const ENV_FILE = process.env.AUTOREPLY_ENV_FILE ?? ".env.local";

const LINE = /^([A-Z0-9_]+)=(.*)$/;

export function ensureEnvFile(): boolean {
  if (existsSync(ENV_FILE)) return false;
  copyFileSync(".env.example", ENV_FILE);
  return true;
}

export function readEnvFile(): Map<string, string> {
  const values = new Map<string, string>();
  for (const line of readFileSync(ENV_FILE, "utf8").split(/\r?\n/)) {
    const match = LINE.exec(line);
    if (match) values.set(match[1], match[2].trim());
  }
  return values;
}

export function writeEnvValues(values: Record<string, string>): void {
  const lines = readFileSync(ENV_FILE, "utf8").split(/\r?\n/);
  const pending = new Map(Object.entries(values));
  const updated = lines.map((line) => {
    const match = LINE.exec(line);
    if (!match || !pending.has(match[1])) return line;
    const value = pending.get(match[1]);
    pending.delete(match[1]);
    return `${match[1]}=${value}`;
  });
  if (pending.size > 0) {
    if (updated.at(-1) === "") updated.pop();
    for (const [key, value] of pending) updated.push(`${key}=${value}`);
    updated.push("");
  }
  writeFileSync(ENV_FILE, updated.join("\n"));
  chmodSync(ENV_FILE, 0o600);
}
