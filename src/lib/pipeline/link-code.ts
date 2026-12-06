import { randomBytes } from "node:crypto";

// See planning/01-prd.md#f-010 and CL-009

export function generateLinkCode(): string {
  return randomBytes(16).toString("base64url");
}
