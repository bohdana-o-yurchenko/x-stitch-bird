import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../tests/support/pgliteDb";

const h = vi.hoisted(() => ({ db: null as null | { sql: (s: TemplateStringsArray, ...v: unknown[]) => Promise<Record<string, unknown>[]> } }));
vi.mock("./db", () => ({ sql: (s: TemplateStringsArray, ...v: unknown[]) => h.db!.sql(s, ...v) }));

const access = await import("./access");
const admin = await import("./adminAccess");

let db: Awaited<ReturnType<typeof createTestDb>>, u1: string, u2: string;

beforeAll(async () => {
  db = await createTestDb();
  h.db = db;
});
afterAll(() => db.close());
beforeEach(async () => {
  await db.clear();
  u1 = await db.user("me@example.com");
  u2 = await db.user("you@example.com");
});

describe("who someone is, as the database says (SPEC §15.68)", () => {
  it("a new account: free, no grants, not an admin — and no stash", async () => {
    expect(await access.whoIs(u1)).toEqual({ signedIn: true, admin: false, plan: "free", grants: [] });
    expect((await access.accessOf(u1)).features.stash).toBe("read");
  });

  it("the admin role, among others, counts", async () => {
    await db.sql`update neon_auth."user" set role = 'user, admin' where id = ${u1}`;
    expect((await access.whoIs(u1)).admin).toBe(true);
    expect((await access.accessOf(u1)).features.stash).toBe("use");
  });

  it("a grant gives its feature to that person only, until it ends; unknown features are ignored", async () => {
    await admin.setAccess(u1, { plan: "free", grants: [{ feature: "stash", note: "tester" }] });
    await db.sql`insert into feature_grants (user_id, feature) values (${u1}, 'teleport')`;
    expect((await access.accessOf(u1)).features).toEqual({ stash: "use", projects: "read", design: "none", stitch: "none" });
    expect((await access.accessOf(u2)).features.stash).toBe("read");
    await db.sql`update feature_grants set until = now() - interval '1 minute' where user_id = ${u1}`;
    expect((await access.accessOf(u1)).features.stash).toBe("read");
  });

  it("a plan counts until it ends", async () => {
    await admin.setAccess(u1, { plan: "pro", until: new Date(Date.now() + 86_400_000).toISOString(), grants: [] });
    expect(await access.planOf(u1)).toBe("pro");
    expect((await access.limitsOf(u1)).patterns).toBeGreaterThan(0);
    await admin.setAccess(u1, { plan: "pro", until: new Date(Date.now() - 1000).toISOString(), grants: [] });
    expect(await access.planOf(u1)).toBe("free");
  });
});

describe("the admin page's list and changes", () => {
  it("finds accounts by email, with their plan and grants", async () => {
    await admin.setAccess(u1, { plan: "pro", note: "friend", grants: [{ feature: "stash" }, { feature: "projects", until: "2030-01-01T00:00:00.000Z" }] });
    const [me] = await admin.listAccess("ME@");
    expect(me).toMatchObject({ id: u1, email: "me@example.com", admin: false, plan: "pro", planUntil: null, note: "friend" });
    expect(me!.grants.map((g) => [g.feature, g.until])).toEqual([["projects", "2030-01-01T00:00:00.000Z"], ["stash", null]]);
    expect((await admin.listAccess("")).map((a) => a.email)).toEqual(["me@example.com", "you@example.com"]);
  });

  it("setting replaces the grants; free without a note drops the plan row", async () => {
    await admin.setAccess(u1, { plan: "pro", grants: [{ feature: "stash" }, { feature: "projects" }] });
    await admin.setAccess(u1, { plan: "free", grants: [{ feature: "projects" }] });
    const [me] = await admin.listAccess("me@");
    expect(me!.grants.map((g) => g.feature)).toEqual(["projects"]);
    expect(await db.sql`select * from account_plans`).toEqual([]);
  });

  it("refuses what isn't a change of access", () => {
    for (const bad of [null, {}, { plan: "gold", grants: [] }, { plan: "free", grants: [{ feature: "teleport" }] }, { plan: "free", grants: [], until: "soon" }, { plan: "free", grants: [{ feature: "stash" }, { feature: "stash" }] }])
      expect(admin.cleanAccessChange(bad)).toBeNull();
    expect(admin.cleanAccessChange({ plan: "pro", until: null, note: " x ", grants: [{ feature: "stash", until: null, note: "" }] })).toEqual({ plan: "pro", note: "x", grants: [{ feature: "stash", note: "" }] });
  });
});
