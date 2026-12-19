const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const databaseId = process.env.CLOUDFLARE_D1_DATABASE_ID;
const apiToken = process.env.CLOUDFLARE_API_TOKEN;

export const useD1 =
  (process.env.BUILDROUND_MODE ?? "demo") === "live" &&
  process.env.BUILDROUND_DATABASE === "d1" &&
  Boolean(accountId && databaseId && apiToken);

function normalizeParams(params: unknown[]) {
  return params.map((p) => {
    if (p instanceof Date) return p.getTime();
    if (typeof p === "boolean") return p ? 1 : 0;
    return p ?? null;
  });
}

export async function d1Query(
  sql: string,
  params: unknown[] = [],
): Promise<{ columns: string[]; rows: unknown[][]; changes: number }> {
  if (!accountId || !databaseId || !apiToken) {
    throw new Error(
      "Set CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_D1_DATABASE_ID, and CLOUDFLARE_API_TOKEN for D1.",
    );
  }
  const trimmed = sql.trim().toLowerCase();
  if (
    trimmed === "begin" ||
    trimmed.startsWith("begin ") ||
    trimmed === "commit" ||
    trimmed === "rollback"
  ) {
    return { columns: [], rows: [], changes: 0 };
  }

  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/raw`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sql, params: normalizeParams(params) }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    },
  );
  const data = (await res.json()) as {
    success?: boolean;
    errors?: { message?: string }[];
    result?: {
      results?: { columns?: string[]; rows?: unknown[][] };
      meta?: { changes?: number };
    }[];
  };
  if (!res.ok || !data.success) {
    const msg =
      data.errors?.map((e) => e.message).filter(Boolean).join("; ") ||
      `D1 HTTP ${res.status}`;
    throw new Error(`Cloudflare D1 query failed: ${msg}`);
  }
  const first = data.result?.[0];
  return {
    columns: first?.results?.columns ?? [],
    rows: first?.results?.rows ?? [],
    changes: first?.meta?.changes ?? 0,
  };
}
