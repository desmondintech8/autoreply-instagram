import { withMcpAuth } from "mcp-handler";
import { verifyMcpToken } from "@/lib/mcp/auth";
import { mcpHandler } from "@/lib/mcp/handler";

// See planning/01-prd.md#f-013-mcp-analytics-server-v1 and planning/decisions.md#D-037

export const dynamic = "force-dynamic";

const authed = withMcpAuth(mcpHandler, verifyMcpToken, { required: true });

export { authed as GET, authed as POST, authed as DELETE };
