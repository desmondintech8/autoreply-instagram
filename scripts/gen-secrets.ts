import { generateSecrets } from "./lib/secrets";

for (const [name, value] of Object.entries(generateSecrets())) {
  console.log(`${name}=${value}`);
}
