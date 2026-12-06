import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { verifyMcpToken } from "@/lib/mcp/auth";
import { registerTools } from "@/lib/mcp/tools";

// See planning/01-prd.md#f-013-mcp-analytics-server-v1 and planning/decisions.md#D-037

export const dynamic = "force-dynamic";

const handler = createMcpHandler(registerTools, {
  serverInfo: { name: "autoreply-instagram", version: "1.0.0" },
});

const authed = withMcpAuth(handler, verifyMcpToken, { required: true });

export { authed as GET, authed as POST, authed as DELETE };
