import { createClient } from "@supabase/supabase-js";
import fixture from "./fixture.json";
import { tables, validateDataset } from "./model";

export async function loadReference() {
  const source = process.env.REFERENCE_SOURCE || "fixture";
  if (source === "fixture") {
    return { reference: validateDataset(fixture), source: "Fixture", scope: "fixture" };
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  try {
    if (source !== "supabase" || !url || !key) throw new Error("Missing Supabase configuration");
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    });
    const entries = await Promise.all(tables.map(async (table) => {
      const pageSize = 500;
      const rows: unknown[] = [];
      for (let start = 0; ; start += pageSize) {
        const { data, error } = await client.from(table).select("*").order("id")
          .range(start, start + pageSize - 1).abortSignal(AbortSignal.timeout(6000));
        if (error) throw new Error(`Read failed for ${table} (${error.code || "request failed"})`);
        rows.push(...data);
        if (data.length < pageSize) return [table, rows];
      }
    }));
    const reference = validateDataset(Object.fromEntries(entries));
    return { reference, source: "Supabase", scope: new URL(url).origin };
  } catch {
    return {
      reference: validateDataset(fixture), source: "Fixture fallback", scope: "fixture",
      notice: "Supabase reference data is unavailable. This workspace is using the bundled fictional fixture. Check the connection, migration and seed.",
    };
  }
}
