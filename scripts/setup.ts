import * as webpush from "web-push";
import { hashPassword } from "../src/lib/crypto/password-hash";
import {
  ENV_FILE,
  ensureEnvFile,
  readEnvFile,
  writeEnvValues,
} from "./lib/env-file";
import { prompt } from "./lib/prompt";
import { generateSecrets } from "./lib/secrets";

const MIN_PASSWORD = 16;

const created = ensureEnvFile();
console.log(
  created
    ? `\nCreated ${ENV_FILE} from .env.example.\n`
    : `\nUpdating ${ENV_FILE}. Anything you already filled in is kept.\n`,
);

const current = readEnvFile();
const isSet = (key: string) => (current.get(key) ?? "") !== "";
const values: Record<string, string> = {};

for (const [key, value] of Object.entries(generateSecrets())) {
  if (!isSet(key)) values[key] = value;
}

if (!isSet("VAPID_PUBLIC_KEY") || !isSet("VAPID_PRIVATE_KEY")) {
  const keys = webpush.generateVAPIDKeys();
  values.VAPID_PUBLIC_KEY = keys.publicKey;
  values.VAPID_PRIVATE_KEY = keys.privateKey;
}

if (!isSet("OWNER_TIMEZONE")) {
  values.OWNER_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
}

if (!isSet("OWNER_USERNAME")) {
  let username = "";
  while (!username) {
    username = (
      await prompt("Pick a username for signing in to your dashboard: ")
    ).trim();
  }
  values.OWNER_USERNAME = username;
}

if (!isSet("OWNER_PASSWORD_HASH")) {
  for (;;) {
    const password = await prompt(
      `Pick a password (at least ${MIN_PASSWORD} characters, hidden as you type): `,
      { hidden: true },
    );
    if (password.length < MIN_PASSWORD) {
      console.log(`Too short. Use at least ${MIN_PASSWORD} characters.`);
      continue;
    }
    const again = await prompt("Type it again: ", { hidden: true });
    if (again !== password) {
      console.log("They did not match. Try again.");
      continue;
    }
    values.OWNER_PASSWORD_HASH = await hashPassword(password);
    break;
  }
}

if (!isSet("VAPID_SUBJECT")) {
  const email = (
    await prompt(
      "Your email, only used to send alerts to your phone (press Enter to skip): ",
    )
  ).trim();
  if (email) values.VAPID_SUBJECT = `mailto:${email}`;
}

writeEnvValues(values);

const after = readEnvFile();
const todo = [
  ["APP_URL", "your Vercel address, see README step 4"],
  ["DATABASE_URL", "run: npm run db:setup"],
  ["META_APP_SECRET", "from your Meta app, see README step 1"],
].filter(([key]) => (after.get(key) ?? "") === "");

console.log(`\nSaved to ${ENV_FILE}.`);
if (todo.length === 0) {
  console.log("All required values are filled in.");
} else {
  console.log("Still to fill in:");
  for (const [key, hint] of todo) console.log(`  ${key}  (${hint})`);
}
