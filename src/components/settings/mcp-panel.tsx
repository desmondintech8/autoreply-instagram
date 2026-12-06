import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getEnv } from "@/lib/env";
import { CopyButton } from "./copy-button";

// See planning/01-prd.md#f-013-mcp-analytics-server-v1 and planning/decisions.md#D-037

export function McpPanel() {
  const env = getEnv();
  const url = `${env.APP_URL}/api/mcp`;
  const tokenSet = Boolean(env.MCP_TOKEN);
  const command = `claude mcp add --transport http autoreply ${url} --header "Authorization: Bearer <MCP_TOKEN>"`;
  return (
    <Card>
      <CardHeader>
        <CardTitle>claude code (mcp)</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <div className="grid gap-1">
          <span className="text-label text-text">mcp url</span>
          <div className="flex gap-2">
            <Input mono readOnly value={url} aria-label="mcp url" />
            <CopyButton value={url} label="copy mcp url" />
          </div>
        </div>
        <p className="flex items-center gap-2 text-body text-text">
          <code className="font-mono">MCP_TOKEN</code>
          <Badge>{tokenSet ? "set" : "not set"}</Badge>
        </p>
        <div className="grid gap-1">
          <span className="text-label text-text">connect command</span>
          <div className="flex gap-2">
            <Input
              mono
              readOnly
              value={command}
              aria-label="claude mcp add command"
            />
            <CopyButton value={command} label="copy command" />
          </div>
          <p className="text-caption text-text-muted">
            replace <code className="font-mono">&lt;MCP_TOKEN&gt;</code> with
            the value from your env vars.
          </p>
        </div>
        <p className="text-caption text-text-muted">
          heads up: this token can create, edit, pause and delete rules.
        </p>
      </CardContent>
    </Card>
  );
}
