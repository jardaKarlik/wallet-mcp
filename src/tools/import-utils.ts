import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as fs from "fs";
import type { WalletConfig } from "../api.js";
import { createRecords } from "../api.js";

// ─── CSV Parsing Utilities ───

export function detectDelimiter(firstLine: string): string {
  const delimiters = [",", ";", "\t", "|"];
  let best = ",";
  let bestCount = 0;
  for (const d of delimiters) {
    const count = (firstLine.match(new RegExp(d === "|" ? "\\|" : d, "g")) || []).length;
    if (count > bestCount) { bestCount = count; best = d; }
  }
  return best;
}

function parseCSVLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') { current += '"'; i++; }
      else if (ch === '"') { inQuotes = false; }
      else { current += ch; }
    } else {
      if (ch === '"') { inQuotes = true; }
      else if (ch === delimiter) { result.push(current.trim()); current = ""; }
      else { current += ch; }
    }
  }
  result.push(current.trim());
  return result;
}

export function parseCSV(content: string, delimiter: string = ","): Record<string, string>[] {
  const lines = content.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length < 2) return [];
  const headers = parseCSVLine(lines[0], delimiter);
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i], delimiter);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => { row[h] = values[idx] || ""; });
    rows.push(row);
  }
  return rows;
}

export function parseAmount(raw: string): number | null {
  if (!raw) return null;
  let cleaned = raw.replace(/[^0-9.,\-+]/g, "");
  if (cleaned.includes(",") && cleaned.includes(".")) {
    const lastComma = cleaned.lastIndexOf(",");
    const lastDot = cleaned.lastIndexOf(".");
    if (lastComma > lastDot) { cleaned = cleaned.replace(/\./g, "").replace(",", "."); }
    else { cleaned = cleaned.replace(/,/g, ""); }
  } else if (cleaned.includes(",")) {
    const parts = cleaned.split(",");
    if (parts.length === 2 && parts[1].length <= 2) { cleaned = cleaned.replace(",", "."); }
    else { cleaned = cleaned.replace(/,/g, ""); }
  }
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

export function parseDateToISO(raw: string, format?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) return d.toISOString();
  }
  const slashMatch = trimmed.match(/^(\d{1,2})[\/\.\-](\d{1,2})[\/\.\-](\d{2,4})$/);
  if (slashMatch) {
    let [, d, m, y] = slashMatch;
    if (format === "MM/DD/YYYY") { [d, m] = [m, d]; }
    if (y.length === 2) y = "20" + y;
    const iso = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}T12:00:00Z`;
    const date = new Date(iso);
    if (!isNaN(date.getTime())) return iso;
  }
  if (/^\d{8}$/.test(trimmed)) {
    const iso = `${trimmed.slice(0,4)}-${trimmed.slice(4,6)}-${trimmed.slice(6,8)}T12:00:00Z`;
    const date = new Date(iso);
    if (!isNaN(date.getTime())) return iso;
  }
  const fallback = new Date(trimmed);
  if (!isNaN(fallback.getTime())) return fallback.toISOString();
  return null;
}
