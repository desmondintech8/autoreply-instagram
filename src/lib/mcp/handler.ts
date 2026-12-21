import { createMcpHandler } from "mcp-handler";
import { registerTools } from "./tools";

// See planning/01-prd.md#f-013-mcp-analytics-server-v1 and planning/decisions.md#D-042

export const mcpHandler = createMcpHandler(registerTools, {
  serverInfo: { name: "autoreply-instagram", version: "1.0.0" },
});
