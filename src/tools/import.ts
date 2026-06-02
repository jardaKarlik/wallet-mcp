import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as fs from "fs";
import type { WalletConfig } from "../api.js";
import { createRecords } from "../api.js";
import { detectDelimiter, parseCSV, parseAmount, parseDateToISO } from "./import-utils.js";

export function registerImportTools(server: McpServer, config: WalletConfig) {
  // Tool 1: Parse and preview CSV
  server.tool(
    "wallet_parse_csv",
    "Parse a CSV file and preview rows. Use BEFORE importing to verify column mapping.",
    {
      filePath: z.string().describe("Absolute path to CSV file"),
      delimiter: z.string().optional(),
      maxPreviewRows: z.number().optional().default(10),
    },
    async (params) => {
      try {
        const content = fs.readFileSync(params.filePath, "utf-8");
        const delimiter = params.delimiter || detectDelimiter(content.split(/\r?\n/)[0]);
        const rows = parseCSV(content, delimiter);
        const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
        return {
          content: [{ type: "text", text: JSON.stringify({
            filePath: params.filePath, detectedDelimiter: delimiter,
            totalRows: rows.length, columns: headers, preview: rows.slice(0, params.maxPreviewRows)
          }, null, 2) }],
        };
      } catch (err: any) {
        return { content: [{ type: "text", text: `Error: ${err.message}` }], isError: true };
      }
    }
  );

  // Tool 2: Import CSV to Wallet
  server.tool(
    "wallet_import_csv",
    "Import CSV records into Wallet in batches of 20. Requires accountId, dateField, amountField.",
    {
      filePath: z.string(),
      accountId: z.string().describe("Target Wallet account UUID"),
      dateField: z.string().describe("CSV column for date"),
      amountField: z.string().describe("CSV column for amount"),
      dateFormat: z.string().optional().describe("'DD/MM/YYYY' or 'MM/DD/YYYY'"),
      descriptionField: z.string().optional().describe("CSV column for counterParty"),
      noteField: z.string().optional(),
      paymentTypeField: z.string().optional(),
      defaultPaymentType: z.enum(["cash","debit_card","credit_card","transfer","voucher","mobile_payment","web_payment"]).optional().default("debit_card"),
      categoryId: z.string().optional(),
      delimiter: z.string().optional(),
      dryRun: z.boolean().optional().default(false),
      expenseSignConvention: z.enum(["negative_is_expense","positive_is_expense"]).optional().default("negative_is_expense"),
    },
    async (params) => {
      try {
        const content = fs.readFileSync(params.filePath, "utf-8");
        const delimiter = params.delimiter || detectDelimiter(content.split(/\r?\n/)[0]);
        const rows = parseCSV(content, delimiter);
        if (rows.length === 0) return { content: [{ type: "text", text: "CSV empty or unparseable." }] };
        
        const results: any[] = [];
        const walletRecords: any[] = [];
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          let amount = parseAmount(row[params.amountField]);
          if (amount === null || amount === 0) { results.push({ row: i+1, status: "skipped", error: "Invalid amount" }); continue; }
          if (params.expenseSignConvention === "positive_is_expense") amount = -amount;
          const dateISO = parseDateToISO(row[params.dateField], params.dateFormat);
          if (!dateISO) { results.push({ row: i+1, status: "skipped", error: "Invalid date" }); continue; }
          
          const rec: any = { accountId: params.accountId, amount: amount.toFixed(2), recordDate: dateISO, paymentType: params.defaultPaymentType };
          if (params.categoryId) rec.categoryId = params.categoryId;
          if (params.descriptionField && row[params.descriptionField]) rec.counterParty = row[params.descriptionField].slice(0,255);
          if (params.noteField && row[params.noteField]) rec.note = row[params.noteField].slice(0,255);
          if (params.paymentTypeField && row[params.paymentTypeField]) {
            const pt = row[params.paymentTypeField].toLowerCase().replace(/\s+/g,"_");
            if (["cash","debit_card","credit_card","transfer","voucher","mobile_payment","web_payment"].includes(pt)) rec.paymentType = pt;
          }
          walletRecords.push(rec);
          results.push({ row: i+1, status: "ready", record: rec });
        }
        
        if (params.dryRun) {
          return { content: [{ type: "text", text: JSON.stringify({ dryRun: true, totalRows: rows.length, readyToImport: results.filter(r=>r.status==="ready").length, skipped: results.filter(r=>r.status==="skipped").length, samples: walletRecords.slice(0,5) }, null, 2) }] };
        }
        
        let totalSucceeded = 0, totalFailed = 0;
        const batchResults: any[] = [];
        for (let i = 0; i < walletRecords.length; i += 20) {
          const batch = walletRecords.slice(i, i+20);
          const res = await createRecords(config, batch);
          if (res.status === 200) { totalSucceeded += batch.length; batchResults.push({ batch: i/20, status: "ok" }); }
          else if (res.status === 207) { const s = res.data?.summary||{}; totalSucceeded += s.succeeded||0; totalFailed += (s.clientErrors||0)+(s.serverErrors||0); batchResults.push({ batch: i/20, status: "partial", summary: s }); }
          else { totalFailed += batch.length; batchResults.push({ batch: i/20, status: "error", http: res.status }); }
        }
        
        return { content: [{ type: "text", text: JSON.stringify({ importComplete: true, totalRows: rows.length, skipped: results.filter(r=>r.status==="skipped").length, attempted: walletRecords.length, succeeded: totalSucceeded, failed: totalFailed, batches: batchResults }, null, 2) }] };
      } catch (err: any) {
        return { content: [{ type: "text", text: `Import error: ${err.message}` }], isError: true };
      }
    }
  );
}
