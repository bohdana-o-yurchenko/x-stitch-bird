import { describe, expect, it } from "vitest";
import { createTestDb } from "../../tests/support/pgliteDb";

/* Migration 012: every account there is given designing as a row, admins too — never stitching; run twice, the same. */

describe("migration 012", () => {
  it("gives every account designing and nothing else; keeps what was given; a second run changes nothing", async () => {
    const db = await createTestDb({ before: "012" });
    try {
      const add = async (email: string, role?: string) =>
        (await db.pg.query<{ id: string }>(`insert into neon_auth."user" (email, role) values ($1, $2) returning id`, [email, role ?? null])).rows[0]!.id;
      const plain = await add("a@example.com"), admin = await add("b@example.com", "admin"), tester = await add("c@example.com");
      await db.pg.query(`insert into feature_grants (user_id, feature, note) values ($1, 'stitch', 'tester')`, [tester]);
      await db.migrate();
      const grants = async () =>
        (await db.pg.query<{ user_id: string; feature: string; note: string }>(`select user_id, feature, note from feature_grants order by user_id, feature`)).rows;
      const first = await grants();
      const of = (u: string) => first.filter((g) => g.user_id === u).map((g) => g.feature);
      expect(of(plain)).toEqual(["design"]);
      expect(of(admin)).toEqual(["design"]);
      expect(of(tester)).toEqual(["design", "stitch"]);
      expect(first.find((g) => g.user_id === tester && g.feature === "stitch")!.note).toBe("tester");
      await db.migrate(["012_roles.sql"]);
      expect(await grants()).toEqual(first);
    } finally {
      await db.close();
    }
  });
});
