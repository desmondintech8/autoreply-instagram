import { verifyMcpToken } from "@/lib/mcp/auth";
import { mcpHandler } from "@/lib/mcp/handler";

// See planning/decisions.md#D-042

export const dynamic = "force-dynamic";

async function handle(
  req: Request,
  ctx: { params: Promise<{ token: string }> },
): Promise<Response> {
  const { token } = await ctx.params;
  if (!verifyMcpToken(req, token)) {
    return new Response("Not found", { status: 404 });
  }
  return mcpHandler(req);
}

export { handle as GET, handle as POST, handle as DELETE };
