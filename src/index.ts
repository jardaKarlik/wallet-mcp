import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import type { WalletConfig } from "./api.js";
import { getBudgets, deleteEntities, getReferences } from "./api.js";
import { registerRecordTools } from "./tools/records.js";
import { registerAccountTools } from "./tools/accounts.js";
import { registerCategoryTools } from "./tools/categories.js";
import { registerImportTools } from "./tools/import.js";

async function main() {
  const apiToken = process.env.WALLET_API_TOKEN;
  if (!apiToken) {
    console.error("Error: WALLET_API_TOKEN environment variable is required.");
    process.exit(1);
  }

  const config: WalletConfig = { apiToken };

  const server = new McpServer({
    name: "wallet-mcp",
    version: "1.0.0",
  });

  // Register all tool groups
  registerRecordTools(server, config);
  registerAccountTools(server, config);
  registerCategoryTools(server, config);
  registerImportTools(server, config);

  // Budget tools
  server.tool(
    "wallet_get_budgets",
    "List all budgets.",
    {
      limit: z.string().optional(),
      offset: z.string().optional(),
    },
    async (params) => {
      const query: Record<string, string> = {};
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined) query[k] = v;
      }
      const res = await getBudgets(config, query);
      return {
        content: [{ type: "text", text: JSON.stringify({ status: res.status, data: res.data }, null, 2) }],
      };
    }
  );

  server.tool(
    "wallet_delete_entities",
    "Delete up to 10 entities by type and IDs. Supported types: records, budgets, standing-orders, record-rules, categories (custom only).",
    {
      type: z.enum(["records", "budgets", "standing-orders", "record-rules", "categories"]),
      ids: z.array(z.string()).max(10),
    },
    async (params) => {
      const res = await deleteEntities(config, params.type, params.ids);
      return {
        content: [{ type: "text", text: JSON.stringify({ status: res.status, data: res.data }, null, 2) }],
      };
    }
  );

  server.tool(
    "wallet_get_references",
    "Check what entities reference the given IDs. Use before deleting categories or records.",
    {
      type: z.string().describe("Entity type, e.g. 'categories', 'records'"),
      ids: z.string().describe("Comma-separated UUIDs (max 10)"),
    },
    async (params) => {
      const res = await getReferences(config, params.type, params.ids);
      return {
        content: [{ type: "text", text: JSON.stringify({ status: res.status, data: res.data }, null, 2) }],
      };
    }
  );

  // Start the server
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Wallet MCP Server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
