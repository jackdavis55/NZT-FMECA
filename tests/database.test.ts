import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import fixture from "../lib/fixture.json";
import { tables } from "../lib/model";

test("schema, seed and anonymous read-only privileges work in PostgreSQL", async () => {
  const db = new PGlite();
  try {
    await db.exec("CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;");
    await db.exec(readFileSync("supabase/migrations/20261203000000_reference.sql", "utf8"));
    const seed = readFileSync("supabase/seed.sql", "utf8");
    await db.exec(seed);
    await db.exec(seed);
    const grants = await db.query<{ name: string; rls: boolean; can_write: boolean }>(`
      SELECT relname AS name, relrowsecurity AS rls,
        has_table_privilege('anon', oid, 'INSERT, UPDATE, DELETE, TRUNCATE') AS can_write
      FROM pg_class WHERE relnamespace = 'public'::regnamespace AND relkind = 'r'
    `);
    assert.equal(grants.rows.length, tables.length);
    assert.ok(grants.rows.every(({ rls, can_write }) => rls && !can_write));
    await db.exec("SET ROLE anon");
    for (const table of tables) {
      const result = await db.query<{ count: number }>(`SELECT COUNT(*)::int AS count FROM public.${table}`);
      assert.equal(result.rows[0].count, fixture[table].length);
    }
    await assert.rejects(db.exec("UPDATE public.assets SET name = 'unapproved'"), /permission denied/);
    await db.exec("RESET ROLE");
    await assert.rejects(db.exec("UPDATE public.failure_modes SET detection = 6"), /check constraint/);
    await assert.rejects(db.exec("UPDATE public.spvs SET asset_id = 'A-101'"), /foreign key/);
  } finally {
    await db.close();
  }
});
