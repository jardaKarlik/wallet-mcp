import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { WalletConfig } from "../api.js";
import { getAccounts, createAccount } from "../api.js";

export function registerAccountTools(server: McpServer, config: WalletConfig) {
  server.tool(
    "wallet_get_accounts",
    "List all accounts in Wallet. Supports pagination.",
    {
      limit: z.string().optional(),
      offset: z.string().optional(),
    },
    async (params) => {
      const query: Record<string, string> = {};
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined) query[k] = v;
      }
      const res = await getAccounts(config, query);
      return {
        content: [{ type: "text", text: JSON.stringify({ status: res.status, data: res.data }, null, 2) }],
      };
    }
  );

  server.tool(
    "wallet_create_account",
    "Create a new account. Required: name (max 80), accountType (General/Cash/CurrentAccount/SavingAccount/Insurance), currencyCode (ISO 4217), initialBalance. Max 50 accounts per user.",
    {
      name: z.string().max(80),
      accountType: z.enum(["General", "Cash", "CurrentAccount", "SavingAccount", "Insurance"]),
      currencyCode: z.string().describe("ISO 4217 code, e.g. USD, EUR, THB"),
      initialBalance: z.string().describe("DECIMAL(19,2)"),
      color: z.string().optional().describe("One of 16 supported colors"),
    },
    async (params) => {
      const res = await createAccount(config, params);
      return {
        content: [{ type: "text", text: JSON.stringify({ status: res.status, data: res.data }, null, 2) }],
      };
    }
  );
}
