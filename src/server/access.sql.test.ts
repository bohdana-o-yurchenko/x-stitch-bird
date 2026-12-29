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
  it("a new account: free, not an admin — given designing and stitching as rows the first time it's seen (redesign 4b, B6)", async () => {
    expect(await db.sql`select feature from feature_grants where user_id = ${u1}`).toEqual([]);
    expect(await access.whoIs(u1)).toEqual({ signedIn: true, admin: false, plan: "free", grants: ["design", "stitch"] });
    expect(await db.sql`select feature, until from feature_grants where user_id = ${u1} order by feature`).toEqual([{ feature: "design", until: null }, { feature: "stitch", until: null }]);
    expect((await access.accessOf(u1)).roles).toEqual({ design: "use", stitch: "use" });
  });

  it("an account from before, only designing: given stitching the next time it's seen, its designing as it was", async () => {
    await db.sql`insert into feature_grants (user_id, feature, until, note) values (${u1}, 'design', '2099-01-01', 'friend')`;
    expect([...(await access.whoIs(u1)).grants].sort()).toEqual(["design", "stitch"]);
    expect(await db.sql`select feature, note from feature_grants where user_id = ${u1} order by feature`).toEqual([{ feature: "design", note: "friend" }, { feature: "stitch", note: "" }]);
  });

  it("only stitching stays only stitching", async () => {
    await admin.setAccess(u1, { plan: "free", grants: [{ role: "stitch" }] });
    expect((await access.whoIs(u1)).grants).toEqual(["stitch"]);
  });

  it("stitching taken away by an admin, or ended, isn't given back; the admin's list doesn't show what was taken", async () => {
    await access.whoIs(u1);
    await admin.setAccess(u1, { plan: "free", grants: [{ role: "design" }] });
    expect((await access.whoIs(u1)).grants).toEqual(["design"]);
    expect((await admin.listAccess("me@"))[0]!.grants.map((g) => g.role)).toEqual(["design"]);
    // saved again as it is listed: still taken
    await admin.setAccess(u1, { plan: "free", grants: [{ role: "design" }] });
    expect((await access.whoIs(u1)).grants).toEqual(["design"]);
    // given again
    await admin.setAccess(u1, { plan: "free", grants: [{ role: "design" }, { role: "stitch" }] });
    expect([...(await access.whoIs(u1)).grants].sort()).toEqual(["design", "stitch"]);
    await admin.setAccess(u1, { plan: "free", grants: [{ role: "design" }, { role: "stitch", until: "2020-01-01T00:00:00.000Z" }] });
    expect((await access.whoIs(u1)).grants).toEqual(["design"]);
  });

  it("a plan set before the account was ever seen takes no role from it", async () => {
    await admin.setAccess(u1, { plan: "pro", grants: [] });
    expect([...(await access.whoIs(u1)).grants].sort()).toEqual(["design", "stitch"]);
  });

  it("every role taken away or ended: designing again, as a row", async () => {
    await access.whoIs(u1);
    await admin.setAccess(u1, { plan: "free", grants: [] });
    expect((await access.whoIs(u1)).grants).toEqual(["design"]);
    await admin.setAccess(u1, { plan: "free", grants: [{ role: "design", until: "2020-01-01T00:00:00.000Z" }] });
    expect((await access.whoIs(u1)).grants).toEqual(["design"]);
    expect(await db.sql`select until from feature_grants where user_id = ${u1} and feature = 'design'`).toEqual([{ until: null }]);
  });

  it("the admin role, among others, counts — and gives no role: an admin has the ones given, as anyone", async () => {
    await db.sql`update neon_auth."user" set role = 'user, admin' where id = ${u1}`;
    expect((await access.whoIs(u1)).admin).toBe(true);
    await admin.setAccess(u1, { plan: "free", grants: [{ role: "design" }] });
    expect((await access.accessOf(u1)).roles).toEqual({ design: "use", stitch: "none" });
    await admin.setAccess(u1, { plan: "free", grants: [{ role: "design" }, { role: "stitch" }] });
    expect((await access.accessOf(u1)).roles).toEqual({ design: "use", stitch: "use" });
  });

  it("a role is that person's only, until it ends; what is no role (the old features, anything) is ignored", async () => {
    await admin.setAccess(u1, { plan: "free", grants: [{ role: "stitch", note: "tester" }] });
    for (const f of ["teleport", "stash", "projects"]) await db.sql`insert into feature_grants (user_id, feature) values (${u1}, ${f})`;
    expect(await access.whoIs(u1)).toMatchObject({ grants: ["stitch"] });
    expect((await access.accessOf(u1)).roles).toEqual({ design: "none", stitch: "use" });
    await access.whoIs(u2);
    await admin.setAccess(u2, { plan: "free", grants: [{ role: "design" }] });
    expect((await access.accessOf(u2)).roles.stitch).toBe("none");
    expect((await access.accessOf(u1)).roles.stitch).toBe("use");
    await db.sql`update feature_grants set until = now() - interval '1 minute' where user_id = ${u1}`;
    expect((await access.accessOf(u1)).roles).toEqual({ design: "use", stitch: "none" });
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
  it("finds accounts by email, with their plan and roles (nothing that is no role)", async () => {
    await admin.setAccess(u1, { plan: "pro", note: "friend", grants: [{ role: "stitch" }, { role: "design", until: "2030-01-01T00:00:00.000Z" }] });
    await db.sql`insert into feature_grants (user_id, feature) values (${u1}, 'stash')`;
    const [me] = await admin.listAccess("ME@");
    expect(me).toMatchObject({ id: u1, email: "me@example.com", admin: false, plan: "pro", planUntil: null, note: "friend" });
    expect(me!.grants.map((g) => [g.role, g.until])).toEqual([["design", "2030-01-01T00:00:00.000Z"], ["stitch", null]]);
    expect((await admin.listAccess("")).map((a) => a.email)).toEqual(["me@example.com", "you@example.com"]);
  });

  it("setting replaces the roles (and drops what is no role); free without a note drops the plan row", async () => {
    await admin.setAccess(u1, { plan: "pro", grants: [{ role: "design" }, { role: "stitch" }] });
    await db.sql`insert into feature_grants (user_id, feature) values (${u1}, 'projects')`;
    await admin.setAccess(u1, { plan: "free", grants: [{ role: "stitch" }] });
    const [me] = await admin.listAccess("me@");
    expect(me!.grants.map((g) => g.role)).toEqual(["stitch"]);
    expect((await db.sql`select feature from feature_grants`).map((r) => r.feature)).toEqual(["stitch"]);
    expect(await db.sql`select * from account_plans`).toEqual([]);
  });

  it("refuses what isn't a change of access", () => {
    for (const bad of [null, {}, { plan: "gold", grants: [] }, { plan: "free", grants: [{ role: "teleport" }] }, { plan: "free", grants: [{ role: "stash" }] }, { plan: "free", grants: [{ feature: "stitch" }] }, { plan: "free", grants: [], until: "soon" }, { plan: "free", grants: [{ role: "stitch" }, { role: "stitch" }] }])
      expect(admin.cleanAccessChange(bad)).toBeNull();
    expect(admin.cleanAccessChange({ plan: "pro", until: null, note: " x ", grants: [{ role: "stitch", until: null, note: "" }] })).toEqual({ plan: "pro", note: "x", grants: [{ role: "stitch", note: "" }] });
  });
});
