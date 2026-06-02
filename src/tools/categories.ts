import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { WalletConfig } from "../api.js";
import { getCategories, createCustomCategory } from "../api.js";

export function registerCategoryTools(server: McpServer, config: WalletConfig) {
  server.tool(
    "wallet_get_categories",
    "List all categories (system + custom). Use these UUIDs when creating records.",
    {
      limit: z.string().optional(),
      offset: z.string().optional(),
    },
    async (params) => {
      const query: Record<string, string> = {};
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined) query[k] = v;
      }
      const res = await getCategories(config, query);
      return {
        content: [{ type: "text", text: JSON.stringify({ status: res.status, data: res.data }, null, 2) }],
      };
    }
  );

  server.tool(
    "wallet_create_custom_category",
    "Create a custom category derived from a base category. Required: name (unique, max 80), parentId (base category UUID). Max 50 custom categories.",
    {
      name: z.string().max(80),
      parentId: z.string().describe("UUID of a system/base category"),
      color: z.string().optional(),
      cardinality: z.enum(["none", "must", "need", "want"]).optional(),
    },
    async (params) => {
      const res = await createCustomCategory(config, params);
      return {
        content: [{ type: "text", text: JSON.stringify({ status: res.status, data: res.data }, null, 2) }],
      };
    }
  );
}
