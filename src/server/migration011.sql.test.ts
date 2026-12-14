import { describe, expect, it } from "vitest";
import { createTestDb } from "../../tests/support/pgliteDb";

/* Migration 011 on v2.5.1's data (B68 §16.2): the old tables copied into the records, the patterns given a seq —
 * idempotent, the newer wins, nothing missing. */

describe("migration 011", () => {
  it("copies every row of the five tables into its kind; run again, nothing changes; rows written since are caught", async () => {
    const db = await createTestDb({ before: "011" });
    try {
      const u = (await db.pg.query<{ id: string }>(`insert into neon_auth."user" (email) values ('a@example.com') returning id`)).rows[0]!.id;
      await db.pg.query(`insert into threads (user_id, id, kind, brand, code, name, hex, updated_at) values
        ($1, 'custom:a', 'thread', 'Kreinik', '032', 'Pearl', '#EEE8D5', '2026-01-01'),
        ($1, 'custom:b', 'bead', 'Toho', '11', '', '#C0C0C0', '2026-01-02')`, [u]);
      await db.pg.query(`insert into user_specials (user_id, id, name, w, h, lines, updated_at) values ($1, 'own:s', 'Star', 2, 2, '[{"x1":0,"y1":0,"x2":2,"y2":2}]', '2026-01-03')`, [u]);
      await db.pg.query(`insert into user_presets (user_id, id, name, uses, updated_at) values ($1, 'own:p', 'Mine', '{"back":true}', '2026-01-04')`, [u]);
      await db.pg.query(`insert into reader_checks (user_id, id, kind, app, marks, updated_at) values ($1, 'x1', 'oxs', 'Ruta', '{"a":{"v":"ok"}}', '2026-01-05')`, [u]);
      await db.pg.query(`insert into user_tips (user_id, state, updated_at) values ($1, '{"v":1,"since":"2026-01-01","day":null,"off":false,"offAt":0,"shown":{},"used":{}}', '2026-01-06')`, [u]);
      await db.migrate();
      const records = async () => (await db.pg.query<{ kind: string; id: string; data: Record<string, unknown>; seq: number }>(`select kind, id, data, seq from user_items order by kind, id`)).rows;
      const first = await records();
      expect(first.map((r) => [r.kind, r.id])).toEqual([["bead", "custom:b"], ["check", "x1"], ["floss", "custom:a"], ["preset", "own:p"], ["special", "own:s"], ["tips", "tips"]]);
      expect(first.find((r) => r.id === "custom:a")!.data).toEqual({ id: "custom:a", kind: "thread", brand: "Kreinik", code: "032", name: "Pearl", hex: "#EEE8D5" });
      expect(first.find((r) => r.id === "tips")!.data).toMatchObject({ id: "tips", v: 1, since: "2026-01-01" });
      // counts per kind: the old table's, per user
      const counts = (await db.pg.query(`select
        (select count(*)::int from threads) as threads, (select count(*)::int from user_items where kind in ('floss', 'bead')) as colours,
        (select count(*)::int from user_specials) as specials, (select count(*)::int from user_items where kind = 'special') as special`)).rows[0];
      expect(counts).toEqual({ threads: 2, colours: 2, specials: 1, special: 1 });
      // again: the same rows, the same seqs
      await db.migrate(["011_records.sql"]);
      expect(await records()).toEqual(first);
      // an old tab wrote to an old table after the deploy: the next run catches it (the newer wins)
      await db.pg.query(`update threads set name = 'Pearl 2', updated_at = '2026-02-01' where id = 'custom:a'`);
      await db.migrate(["011_records.sql"]);
      expect((await records()).find((r) => r.id === "custom:a")!.data).toMatchObject({ name: "Pearl 2" });
    } finally {
      await db.close();
    }
  });

  it("gives the patterns a seq in the order they were changed, the copies and the counter above them; a second run changes nothing", async () => {
    const db = await createTestDb({ before: "011" });
    try {
      const u = (await db.pg.query<{ id: string }>(`insert into neon_auth."user" (email) values ('x@example.com') returning id`)).rows[0]!.id;
      await db.pg.query(`insert into patterns (user_id, id, name, w, h, doc, updated_at) values ($1, 'b', 'B', 1, 1, '{}', '2026-01-02'), ($1, 'a', 'A', 1, 1, '{}', '2026-01-01')`, [u]);
      await db.pg.query(`insert into user_presets (user_id, id, name, uses, updated_at) values ($1, 'own:p', 'Mine', '{}', '2026-01-04')`, [u]);
      await db.migrate();
      const snapshot = async () => ({
        patterns: (await db.pg.query(`select id, seq from patterns order by seq`)).rows,
        items: (await db.pg.query(`select id, seq, rev from user_items order by seq`)).rows,
        counter: (await db.pg.query(`select seq from user_sync where user_id = $1`, [u])).rows,
      });
      const first = await snapshot();
      expect(first).toEqual({ patterns: [{ id: "a", seq: 1 }, { id: "b", seq: 2 }], items: [{ id: "own:p", seq: 3, rev: 1 }], counter: [{ seq: 3 }] });
      await db.migrate(["011_records.sql"]);
      // the rows stay; the counter may have moved on (a copy that meets its row still takes a seq: a gap, never a skip)
      const again = await snapshot();
      expect({ ...again, counter: [] }).toEqual({ ...first, counter: [] });
      const top = Number((again.counter[0] as { seq: number }).seq);
      expect(top).toBeGreaterThanOrEqual(3);
      // and from then on, the triggers carry on from there
      await db.pg.query(`update patterns set name = 'A2' where id = 'a'`);
      expect((await db.pg.query(`select seq from patterns where id = 'a'`)).rows).toEqual([{ seq: top + 1 }]);
    } finally {
      await db.close();
    }
  });
});
