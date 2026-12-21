import { hashPassword } from "../src/lib/crypto/password-hash";
import { prompt } from "./lib/prompt";

const MIN_LENGTH = 16;

const password = await prompt("Password (min 16 chars, hidden): ", {
  hidden: true,
});
if (password.length < MIN_LENGTH) {
  console.error(`Refused: password must be at least ${MIN_LENGTH} characters.`);
  process.exit(1);
}
console.log(`OWNER_PASSWORD_HASH=${await hashPassword(password)}`);
