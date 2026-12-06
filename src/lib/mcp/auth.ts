import { safeEqual } from "@/lib/crypto/safe-equal";
import { getEnv } from "@/lib/env";

// See planning/decisions.md#D-037 and planning/03-tech-stack.md#5

export function verifyMcpToken(_req: Request, bearer?: string) {
  const expected = getEnv().MCP_TOKEN;
  if (!expected || !bearer) return undefined;
  if (!safeEqual(bearer, expected)) return undefined;
  return { token: "mcp", clientId: "owner", scopes: [] as string[] };
}
