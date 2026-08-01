#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type Tool,
} from "@modelcontextprotocol/sdk/types.js";

import { buildClient } from "./meta-client.js";
import { accountTools } from "./tools/accounts.js";
import { campaignTools } from "./tools/campaigns.js";
import { adsetTools } from "./tools/adsets.js";
import { adTools } from "./tools/ads.js";
import { insightTools } from "./tools/insights.js";
import { audienceTools } from "./tools/audiences.js";
import { pageTools } from "./tools/pages.js";

// ─── Merge all tool definitions ───────────────────────────────────────────────
const ALL_TOOLS = [
  ...accountTools,
  ...campaignTools,
  ...adsetTools,
  ...adTools,
  ...insightTools,
  ...audienceTools,
  ...pageTools,
];

// ─── Build a lookup map: name → run function ──────────────────────────────────
const toolMap = new Map(ALL_TOOLS.map((t) => [t.name, t]));

// ─── MCP Tool descriptors (what Claude sees) ─────────────────────────────────
const MCP_TOOLS: Tool[] = ALL_TOOLS.map((t) => ({
  name: t.name,
  description: t.description,
  inputSchema: t.inputSchema as Tool["inputSchema"],
}));

// ─── Server setup ─────────────────────────────────────────────────────────────
const server = new Server(
  { name: "mcp-meta-ads", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: MCP_TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const tool = toolMap.get(name);

  if (!tool) {
    return {
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
      isError: true,
    };
  }

  try {
    const client = buildClient();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await (tool as any).run(client, args ?? {});
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);

    // Surface Meta API error details when available
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const apiError = (err as any)?.response?.data?.error;
    const detail = apiError
      ? `\nMeta API error ${apiError.code}: ${apiError.message} (type: ${apiError.type})`
      : "";

    return {
      content: [{ type: "text", text: `Error calling Meta API: ${message}${detail}` }],
      isError: true,
    };
  }
});

// ─── Start ────────────────────────────────────────────────────────────────────
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Meta Ads MCP server running on stdio");
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
