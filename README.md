# Wallet MCP Server

MCP (Model Context Protocol) server for BudgetBakers Wallet API. Enables AI assistants to manage Wallet records, accounts, categories, and import bank transactions from CSV files.

## Features

- **Record Management**: Create, read, update, delete financial records
- **Account Management**: List and create accounts
- **Category Management**: List and create custom categories
- **CSV Import**: Import bank transactions from CSV exports with automatic parsing and batch processing
- **Budget Management**: List and delete budgets

## Setup

### 1. Get Your Wallet API Token

1. Go to [Wallet Web App](https://app.budgetbakers.com/)
2. Navigate to Settings → API
3. Generate an API token (requires Premium plan)

### 2. Install Dependencies

```bash
cd wallet-mcp
npm install
```

### 3. Configure MCP Client

Add to your MCP client configuration (e.g., Claude Desktop, Cline):

**For Claude Desktop** (`~/Library/Application Support/Claude/claude_desktop_config.json` on Mac):
```json
{
  "mcpServers": {
    "wallet": {
      "command": "npm",
      "args": ["start"],
      "cwd": "/home/j_karleek/wallet-mcp",
      "env": {
        "WALLET_API_TOKEN": "your_api_token_here"
      }
    }
  }
}
```

**For Cline** (`.cline/mcp_settings.json`):
```json
{
  "mcpServers": {
    "wallet": {
      "command": "npm",
      "args": ["start"],
      "cwd": "/home/j_karleek/wallet-mcp",
      "env": {
        "WALLET_API_TOKEN": "your_api_token_here"
      }
    }
  }
}
```

## Available Tools

### Record Tools
- `wallet_get_records` - List records with filtering and pagination
- `wallet_create_records` - Create up to 20 records per batch
- `wallet_patch_records` - Update up to 10 records per batch
- `wallet_delete_records` - Delete up to 10 records

### Account Tools
- `wallet_get_accounts` - List all accounts
- `wallet_create_account` - Create a new account

### Category Tools
- `wallet_get_categories` - List all categories (system + custom)
- `wallet_create_custom_category` - Create a custom category

### Import Tools
- `wallet_parse_csv` - Preview CSV file structure before importing
- `wallet_import_csv` - Import bank transactions from CSV

### Other Tools
- `wallet_get_budgets` - List all budgets
- `wallet_delete_entities` - Delete budgets, standing-orders, record-rules, or custom categories
- `wallet_get_references` - Check what references an entity before deletion

## CSV Import Workflow

### Step 1: Preview Your CSV

Use `wallet_parse_csv` to inspect your bank's CSV export:

```
filePath: "/path/to/bank_export.csv"
```

This will show:
- Detected delimiter (comma, semicolon, tab, etc.)
- Column headers
- Preview of first 10 rows

### Step 2: Get Your Account ID

Use `wallet_get_accounts` to find your target account UUID.

### Step 3: Dry Run Import

Use `wallet_import_csv` with `dryRun: true` to preview what will be imported:

```
filePath: "/path/to/bank_export.csv"
accountId: "your-account-uuid"
dateField: "Date"
amountField: "Amount"
descriptionField: "Description"
dryRun: true
```

### Step 4: Import Records

Run the same command without `dryRun` to actually import:

```
filePath: "/path/to/bank_export.csv"
accountId: "your-account-uuid"
dateField: "Date"
amountField: "Amount"
descriptionField: "Description"
defaultPaymentType: "debit_card"
```

## CSV Import Parameters

| Parameter | Required | Description |
|-----------|----------|-------------|
| `filePath` | Yes | Absolute path to CSV file |
| `accountId` | Yes | Target Wallet account UUID |
| `dateField` | Yes | CSV column name for transaction date |
| `amountField` | Yes | CSV column name for amount |
| `dateFormat` | No | Date format hint: "DD/MM/YYYY" (default) or "MM/DD/YYYY" |
| `descriptionField` | No | CSV column for counterParty/description |
| `noteField` | No | CSV column for note |
| `paymentTypeField` | No | CSV column for payment type |
| `defaultPaymentType` | No | Default if not in CSV (default: "debit_card") |
| `categoryId` | No | Category UUID to assign to all records |
| `delimiter` | No | Column delimiter (auto-detected if omitted) |
| `dryRun` | No | Preview without uploading (default: false) |
| `expenseSignConvention` | No | How expenses are shown: "negative_is_expense" (default) or "positive_is_expense" |

## Supported Date Formats

- ISO 8601: `2024-01-15`, `2024-01-15T10:30:00Z`
- European: `15/01/2024`, `15.01.2024`, `15-01-2024`
- US: `01/15/2024` (set `dateFormat: "MM/DD/YYYY"`)
- Compact: `20240115`

## Supported Amount Formats

- US format: `1,234.56` or `-1,234.56`
- European format: `1.234,56` or `-1.234,56`
- Simple: `1234.56` or `-1234.56`
- With currency: `USD 1,234.56`, `€1.234,56`

## API Limits

- **Rate Limit**: 300 requests/hour (Token Bucket algorithm)
- **Record Limit**: 20,000 records per user
- **Account Limit**: 50 accounts per user
- **Category Limit**: 50 custom categories per user
- **Batch Size**: 20 records per create request, 10 per patch/delete

## Error Handling

- **207 Multi-Status**: Partial batch success - check individual results
- **409 Conflict**: Initial sync in progress - wait and retry
- **429 Too Many Requests**: Rate limit exceeded - wait before retrying

## Development

```bash
# Build TypeScript
npm run build

# Run in development mode with auto-reload
npm run dev
```

## License

MIT
