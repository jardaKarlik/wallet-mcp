const BASE_URL = "https://rest.budgetbakers.com";

export interface WalletConfig {
  apiToken: string;
}

async function walletRequest(
  config: WalletConfig,
  method: string,
  path: string,
  body?: unknown,
  query?: Record<string, string>
): Promise<{ status: number; data: any; headers: Record<string, string> }> {
  const url = new URL(path, BASE_URL);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      url.searchParams.set(k, v);
    }
  }

  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.apiToken}`,
    "Content-Type": "application/json",
    agentHints: "true",
  };

  const res = await fetch(url.toString(), {
    method,
    headers,
    body: body ? JSON.stringify(body) : null,
  });

  const responseHeaders: Record<string, string> = {};
  res.headers.forEach((v, k) => {
    responseHeaders[k] = v;
  });

  let data: any;
  const text = await res.text();
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  return { status: res.status, data, headers: responseHeaders };
}

export async function getRecords(
  config: WalletConfig,
  params: Record<string, string> = {}
) {
  return walletRequest(config, "GET", "/v1/api/records", undefined, params);
}

export async function createRecords(
  config: WalletConfig,
  records: Record<string, unknown>[]
) {
  return walletRequest(config, "POST", "/v1/api/records", records);
}

export async function patchRecords(
  config: WalletConfig,
  patches: Record<string, unknown>[]
) {
  return walletRequest(config, "PATCH", "/v1/api/records", patches);
}

export async function deleteRecords(
  config: WalletConfig,
  ids: string[]
) {
  return walletRequest(config, "DELETE", "/v1/api/records", ids);
}

export async function getAccounts(
  config: WalletConfig,
  params: Record<string, string> = {}
) {
  return walletRequest(config, "GET", "/v1/api/accounts", undefined, params);
}

export async function createAccount(
  config: WalletConfig,
  account: Record<string, unknown>
) {
  return walletRequest(config, "POST", "/v1/api/accounts", account);
}

export async function getCategories(
  config: WalletConfig,
  params: Record<string, string> = {}
) {
  return walletRequest(config, "GET", "/v1/api/categories", undefined, params);
}

export async function createCustomCategory(
  config: WalletConfig,
  category: Record<string, unknown>
) {
  return walletRequest(config, "POST", "/v1/api/categories/custom", category);
}

export async function getBudgets(
  config: WalletConfig,
  params: Record<string, string> = {}
) {
  return walletRequest(config, "GET", "/v1/api/budgets", undefined, params);
}

export async function deleteEntities(
  config: WalletConfig,
  type: string,
  ids: string[]
) {
  return walletRequest(config, "DELETE", `/v1/api/${type}`, ids);
}

export async function getReferences(
  config: WalletConfig,
  type: string,
  ids: string
) {
  return walletRequest(config, "GET", `/v1/api/${type}/references`, undefined, { id: ids });
}
