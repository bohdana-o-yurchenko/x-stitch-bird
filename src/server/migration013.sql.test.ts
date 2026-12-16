import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createTestDb } from "../../tests/support/pgliteDb";

/* 013 (kept in db/later until after the release): drops the five old tables, refusing while one of their rows isn't in
 * the records. The whole file is one query: a failure changes nothing, as in scripts/db/migrate.mjs (one transaction). */

const text = readFileSync(new URL("../../db/later/013_drop_old_tables.sql", import.meta.url), "utf8");
const OLD = ["threads", "user_specials", "user_presets", "reader_checks", "user_tips"];

describe("migration 013", () => {
  it("refuses while an old row isn't copied; drops the tables once 011 ran again; a second run changes nothing", async () => {
    const db = await createTestDb();
    const run = () => db.pg.exec(text);
    const tables = async () => (await db.pg.query<{ t: string }>(`select table_name as t from information_schema.tables where table_schema = 'public' and table_name = any($1)`, [OLD])).rows.length;
    try {
      const u = await db.user();
      // an old app wrote after 011 ran: not in the records yet
      await db.pg.query(`insert into user_presets (user_id, id, name, uses, updated_at) values ($1, 'own:p', 'Mine', '{}', '2026-01-04')`, [u]);
      await expect(run()).rejects.toThrow(/1 old rows are not in user_items/);
      expect(await tables()).toBe(5);

      await db.migrate(["011_records.sql"]);
      await run();
      expect(await tables()).toBe(0);
      expect((await db.pg.query(`select id from user_items where kind = 'preset'`)).rows).toEqual([{ id: "own:p" }]);

      await run();
      expect(await tables()).toBe(0);
    } finally {
      await db.close();
    }
  });
});
