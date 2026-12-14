import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../tests/support/pgliteDb";

/*
 * B68 (§16.2, migration 011): `picture_uses` kept by the triggers answers the picture accounting as the LIKE scans of before did,
 * on the same data — both are run here (the scans as they were), until the scans are gone for good.
 */

const h = vi.hoisted(() => ({ db: null as null | { sql: (s: TemplateStringsArray, ...v: unknown[]) => Promise<Record<string, unknown>[]> } }));
vi.mock("./db", () => ({
  sql: (s: TemplateStringsArray, ...v: unknown[]) => h.db!.sql(s, ...v),
  transaction: async (qs: Promise<unknown>[]) => {
    for (const q of qs) await q;
  },
}));
vi.mock("./storage", () => ({ assets: { delete: async () => {} } }));
const pictures = await import("./pictures");
let db: Awaited<ReturnType<typeof createTestDb>>, u: string;

const img = (n: number) => `img:${n.toString(16).padStart(32, "0")}`;

/** The scans of before `picture_uses`, as they were. */
async function scanned(userId: string) {
  const inPatterns = `exists (select 1 from patterns p where p.user_id = $1 and (coalesce(p.refs::text, '') || coalesce(p.underlay::text, '')) like '%' || i.id || '%')`;
  const inProjects = `exists (select 1 from user_items u where u.user_id = $1 and u.kind = 'project' and u.deleted_at is null and (u.data ->> 'image' = i.id or u.data -> 'file' ->> 'id' = i.id))`;
  const used = (await db.pg.query<{ used: string }>(`select coalesce(sum(i.size), 0)::bigint as used from pictures i where i.user_id = $1 and (i.created_at > now() - interval '1 hour' or ${inPatterns} or ${inProjects})`, [userId])).rows[0]!.used;
  const gone = (await db.pg.query<{ id: string }>(`select i.id from pictures i where i.user_id = $1 and i.created_at < now() - interval '1 day' and not ${inPatterns} and not ${inProjects} order by i.id`, [userId])).rows.map((r) => r.id);
  return { used: Number(used), gone };
}

beforeAll(async () => {
  db = await createTestDb();
  h.db = db;
  u = await db.user();
  for (let n = 1; n <= 8; n++) await db.pg.query(`insert into pictures (user_id, id, size, type, created_at) values ($1, $2, $3, 'image/png', now() - interval '2 days')`, [u, img(n), n * 100]);
  await db.pg.query(`insert into pictures (user_id, id, size, type) values ($1, $2, 1000, 'image/png')`, [u, img(9)]);
  await db.pg.query(`insert into patterns (user_id, id, name, w, h, doc, refs, underlay) values ($1, 'p1', 'P', 1, 1, '{}', $2, $3), ($1, 'p2', 'Q', 1, 1, '{}', $4, null)`,
    [u, JSON.stringify([{ id: "r", image: img(1) }, { id: "s", image: img(2) }]), JSON.stringify({ image: img(3) }), JSON.stringify([{ id: "t", image: img(2) }])]);
  await db.pg.query(`insert into user_items (user_id, kind, id, data) values ($1, 'project', 'project:a', $2), ($1, 'project', 'project:b', $3), ($1, 'stash', 'stash:x', $4)`,
    [u, JSON.stringify({ id: "project:a", image: img(4) }), JSON.stringify({ id: "project:b", file: { id: img(5) } }), JSON.stringify({ id: "stash:x", note: img(6) })]);
});
afterAll(() => db.close());

describe("picture_uses (011)", () => {
  it("the triggers keep a row for each picture a pattern or a project names — nothing else", async () => {
    const rows = (await db.pg.query<{ picture_id: string; owner_kind: string; owner_id: string }>(`select picture_id, owner_kind, owner_id from picture_uses order by picture_id, owner_id`)).rows;
    expect(rows.map((r) => [r.picture_id.slice(-1), r.owner_kind, r.owner_id])).toEqual([
      ["1", "pattern", "p1"], ["2", "pattern", "p1"], ["2", "pattern", "p2"], ["3", "pattern", "p1"], ["4", "project", "project:a"], ["5", "project", "project:b"],
    ]);
  });

  it("the accounting answers as the scans did — and again after changes, a delete and a tombstone", async () => {
    const now = async () => ({ used: await pictures.photoUsage(u), gone: await pictures.uncollected(u) });
    expect(await now()).toEqual(await scanned(u));
    await db.pg.query(`update patterns set refs = $2 where user_id = $1 and id = 'p1'`, [u, JSON.stringify([{ id: "r", image: img(7) }])]);
    await db.pg.query(`update patterns set deleted_at = now(), refs = null, underlay = null where user_id = $1 and id = 'p2'`, [u]);
    await db.pg.query(`update user_items set deleted_at = now() where user_id = $1 and id = 'project:a'`, [u]);
    expect(await now()).toEqual(await scanned(u));
    // p1's references (7) and its underlay (3), and the upload of the last hour (9); project:b's file (5)
    expect(await pictures.spaceParts(u)).toEqual({ references: 700 + 300 + 1000, projects: 500 });
  });
});
