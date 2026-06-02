import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { WalletConfig } from "../api.js";
import { getRecords, createRecords, patchRecords, deleteRecords } from "../api.js";

export function registerRecordTools(server: McpServer, config: WalletConfig) {
  server.tool(
    "wallet_get_records",
    "List records from Wallet. Supports pagination (limit/offset), filtering by amount, recordDate, payee, note, categoryId, accountId. Use filter prefixes: eq., gt., gte., lt., lte., contains., contains-i. for text/range filters.",
    {
      limit: z.string().optional().describe("Max items per page (default 30, max 200)"),
      offset: z.string().optional().describe("Items to skip"),
      amount: z.string().optional().describe("Amount filter, e.g. 'gte.100'"),
      recordDate: z.string().optional().describe("Date filter, e.g. 'gte.2024-01-01' or 'lte.2024-12-31'"),
      payee: z.string().optional().describe("Payee filter, e.g. 'contains-i.Amazon'"),
      note: z.string().optional().describe("Note filter, e.g. 'contains-i.grocery'"),
      categoryId: z.string().optional().describe("Category UUID filter"),
      accountId: z.string().optional().describe("Account UUID filter"),
    },
    async (params) => {
      const query: Record<string, string> = {};
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined) query[k] = v;
      }
      const res = await getRecords(config, query);
      return {
        content: [{ type: "text", text: JSON.stringify({ status: res.status, data: res.data, headers: res.headers }, null, 2) }],
      };
    }
  );

  server.tool(
    "wallet_create_records",
    "Create up to 20 records in a single batch. Required: accountId, amount (negative=expense, positive=income), recordDate (ISO 8601), paymentType (cash/debit_card/credit_card/transfer/voucher/mobile_payment/web_payment). Optional: categoryId, labelIds, note, counterParty, recordState.",
    {
      records: z.array(z.object({
        accountId: z.string().describe("Account UUID"),
        amount: z.string().describe("Amount. Negative=expense, positive=income. DECIMAL(19,2)"),
        recordDate: z.string().describe("ISO 8601 date, e.g. '2024-01-15T10:30:00Z'"),
        paymentType: z.enum(["cash", "debit_card", "credit_card", "transfer", "voucher", "mobile_payment", "web_payment"]),
        categoryId: z.string().optional().describe("Category UUID"),
        labelIds: z.array(z.string()).optional().describe("Label UUIDs"),
        note: z.string().optional().describe("Max 255 chars"),
        counterParty: z.string().optional().describe("Max 255 chars"),
        recordState: z.enum(["cleared", "reconciled", "uncleared"]).optional(),
      })).max(20).describe("Array of records to create (max 20)"),
    },
    async (params) => {
      const res = await createRecords(config, params.records);
      return {
        content: [{ type: "text", text: JSON.stringify({ status: res.status, data: res.data }, null, 2) }],
      };
    }
  );

  server.tool(
    "wallet_patch_records",
    "Update up to 10 records. At least one field required. Fields locked on bank-synced/transfer records: amount, accountId, recordDate. Metadata (note, labels, category, paymentType, counterParty) can be patched on cleared/reconciled bank-synced records.",
    {
      patches: z.array(z.object({
        id: z.string().describe("Record UUID"),
        categoryId: z.string().optional(),
        labelIds: z.array(z.string()).optional(),
        note: z.string().optional(),
        counterParty: z.string().optional(),
        paymentType: z.enum(["cash", "debit_card", "credit_card", "transfer", "voucher", "mobile_payment", "web_payment"]).optional(),
        recordState: z.enum(["cleared", "reconciled", "uncleared"]).optional(),
        recordDate: z.string().optional(),
        amount: z.string().optional(),
      })).max(10).describe("Array of patches (max 10)"),
    },
    async (params) => {
      const res = await patchRecords(config, params.patches);
      return {
        content: [{ type: "text", text: JSON.stringify({ status: res.status, data: res.data }, null, 2) }],
      };
    }
  );

  server.tool(
    "wallet_delete_records",
    "Delete up to 10 records. Not allowed on bank-synced accounts. Transfer pairs must be in same batch.",
    {
      ids: z.array(z.string()).max(10).describe("Record UUIDs to delete (max 10)"),
    },
    async (params) => {
      const res = await deleteRecords(config, params.ids);
      return {
        content: [{ type: "text", text: JSON.stringify({ status: res.status, data: res.data }, null, 2) }],
      };
    }
  );
}
