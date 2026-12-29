export async function queryD1<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID ?? "";
  const CLOUDFLARE_API_TOKEN = process.env.CLOUDFLARE_API_TOKEN ?? "";
  const D1_DATABASE_ID = process.env.D1_DATABASE_ID ?? "";

  if (!CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_API_TOKEN || !D1_DATABASE_ID) {
    throw new Error("Set CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN, D1_DATABASE_ID");
  }

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/d1/database/${D1_DATABASE_ID}/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CLOUDFLARE_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sql, params }),
    },
  );

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`D1 query failed (${response.status}): ${response.statusText} — ${body}`);
  }

  const data = (await response.json()) as {
    success: boolean;
    errors: Array<{ message: string }>;
    result: Array<{ results: T[] }>;
  };
  if (!data.success) throw new Error(`D1 error: ${data.errors[0]?.message ?? "unknown"}`);

  const result = data.result[0];
  if (!result) throw new Error("D1 query returned no result set");
  return result.results;
}
