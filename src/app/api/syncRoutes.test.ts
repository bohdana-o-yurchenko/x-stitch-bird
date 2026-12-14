import { beforeEach, describe, expect, it, vi } from "vitest";

/* B68 step A: the item routes with a base rev (the records engine) answer with codes (§13.3); without one, as before. */

const session = vi.hoisted(() => ({ user: { id: "u1", email: "e@example.com" } as { id: string; email: string } | null }));
vi.mock("@/server/auth", () => ({ currentUserId: async () => session.user?.id ?? null, currentUser: async () => session.user }));
vi.mock("@/server/db", () => ({ sql: vi.fn() }));
vi.mock("@/server/storage", () => ({ assets: {} }));
vi.mock("@/server/roles", () => ({ isAdmin: async () => false }));
const role = vi.hoisted(() => ({ stitch: "use" as "use" | "none" }));
vi.mock("@/server/access", async (orig) => ({
  ...(await orig<typeof import("@/server/access")>()),
  whoIs: vi.fn(async () => ({ signedIn: true, admin: false, plan: "pro", grants: role.stitch === "none" ? ["design"] : ["design", "stitch"] })),
}));
vi.mock("@/server/items", async (orig) => ({
  ...(await orig<typeof import("@/server/items")>()),
  changeItems: vi.fn(async () => true),
  storedItems: vi.fn(async () => new Map()),
}));
const pushed = vi.hoisted(() => ({ calls: [] as unknown[][], answer: null as unknown }));
vi.mock("@/server/sync", async (orig) => ({
  ...(await orig<typeof import("@/server/sync")>()),
  pushItem: vi.fn(async (...a: unknown[]) => (pushed.calls.push(a), pushed.answer)),
}));

const route = await import("./items/[kind]/[id]/route");
const ctx = (kind: string, id: string) => ({ params: Promise.resolve({ kind, id }) }) as never;
const req = (method: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://x/api", { method, headers: { "content-type": "application/json", ...headers }, ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }) }) as never;
const t = { id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 1, metres: 0 };
const record = { kind: "stash", id: t.id, v: 1, rev: 1, seq: 9, data: t, deleted: false };
const H = { "x-base-rev": "0", "x-client-id": "laptop", "x-change-id": "c1", "x-schema": "1", "x-app-version": "2.6.0" };

beforeEach(() => {
  session.user = { id: "u1", email: "e@example.com" };
  role.stitch = "use";
  pushed.calls = [];
  pushed.answer = { ok: true, record };
});

describe("PUT /api/items/:kind/:id with a base rev", () => {
  it("pushes the cleaned item over it, with the change token; answers the stored record", async () => {
    const res = await route.PUT(req("PUT", t, H), ctx("stash", t.id));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(record);
    expect(pushed.calls[0]).toEqual(["u1", "stash", t.id, t, 0, { clientId: "laptop", changeId: "c1", changeIds: [], appVersion: "2.6.0", schema: 1 }]);
  });

  it("409 conflict with the server's copy; update_app, too_many as codes", async () => {
    pushed.answer = { ok: false, error: "conflict", record };
    let res = await route.PUT(req("PUT", t, H), ctx("stash", t.id));
    expect([res.status, await res.json()]).toEqual([409, { error: "conflict", record }]);
    pushed.answer = { ok: false, error: "update_app", record };
    res = await route.PUT(req("PUT", t, H), ctx("stash", t.id));
    expect([res.status, (await res.json()).error]).toEqual([426, "update_app"]);
    pushed.answer = { ok: false, error: "too_many" };
    res = await route.PUT(req("PUT", t, H), ctx("stash", t.id));
    expect([res.status, await res.json()]).toEqual([422, { error: "too_many" }]);
  });

  it("refused before the store: invalid (not one, another id, a bad rev), too_large, session, forbidden", async () => {
    const code = async (r: Response) => [r.status, (await r.json()).error];
    expect(await code(await route.PUT(req("PUT", { ...t, skeins: -1 }, H), ctx("stash", t.id)))).toEqual([400, "invalid"]);
    expect(await code(await route.PUT(req("PUT", t, H), ctx("stash", "stash:dmc:1")))).toEqual([400, "invalid"]);
    expect(await code(await route.PUT(req("PUT", t, { ...H, "x-base-rev": "x" }), ctx("stash", t.id)))).toEqual([400, "invalid"]);
    expect(await code(await route.PUT(req("PUT", { ...t, note: "n".repeat(120_000) }, H), ctx("stash", t.id)))).toEqual([413, "too_large"]);
    expect(await code(await route.PUT(req("PUT", t, H), ctx("nonsense", t.id)))).toEqual([400, "invalid"]);
    role.stitch = "none";
    expect(await code(await route.PUT(req("PUT", t, H), ctx("stash", t.id)))).toEqual([403, "forbidden"]);
    session.user = null;
    expect(await code(await route.PUT(req("PUT", t, H), ctx("stash", t.id)))).toEqual([401, "session"]);
    expect(pushed.calls).toEqual([]);
  });

  it("a project's needs are never stored from a push — each device works them out (§7.4)", async () => {
    const p = { id: "project:abcd1234", name: "Owl", status: "wish", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, created: 1, needsAt: 5,
      needs: { threads: [], beads: [], fabric: { base: "fabric", count: 14, w: 10, h: 10 } } };
    await route.PUT(req("PUT", p, H), ctx("project", p.id));
    const data = pushed.calls[0]![3] as Record<string, unknown>;
    expect(data).not.toHaveProperty("needs");
    expect(data).not.toHaveProperty("needsAt");
    expect(data).toMatchObject({ id: p.id, name: "Owl" });
  });

  it("DELETE with a base rev: a tombstone over it", async () => {
    pushed.answer = { ok: true, record: { ...record, rev: 2, deleted: true, data: null } };
    const res = await route.DELETE(req("DELETE", undefined, H), ctx("stash", t.id));
    expect([res.status, (await res.json()).deleted]).toEqual([200, true]);
    expect(pushed.calls[0]!.slice(0, 5)).toEqual(["u1", "stash", t.id, null, 0]);
  });
});

describe("without a base rev (an app from before)", () => {
  it("saved and removed as always: 204, nothing pushed", async () => {
    expect((await route.PUT(req("PUT", t), ctx("stash", t.id))).status).toBe(204);
    expect((await route.DELETE(req("DELETE", undefined), ctx("stash", t.id))).status).toBe(204);
    expect(pushed.calls).toEqual([]);
    session.user = null;
    const res = await route.PUT(req("PUT", t), ctx("stash", t.id));
    expect([res.status, await res.json()]).toEqual([401, { error: "Sign in first" }]);
  });
});

describe("pictures are cached (B68 §19 W4)", () => {
  it("a preview asked for by its version: the picture, cached for good; another version or none: a short link, not cached", async () => {
    vi.resetModules();
    vi.doMock("@/server/patterns", async (orig) => ({
      ...(await orig<typeof import("@/server/patterns")>()),
      previewOf: async () => ({ key: "users/u1/previews/p.0123456789ab.png", version: "0123456789ab" }),
      previewUrl: async () => "https://bucket/signed",
    }));
    vi.doMock("@/server/storage", () => ({ assets: { download: async () => ({ stream: () => new Blob([new Uint8Array([137, 80])]).stream() }) } }));
    const preview = await import("./patterns/[id]/preview/route");
    const at = (q: string) => preview.GET(new Request(`http://x/api/patterns/p/preview${q}`) as never, { params: Promise.resolve({ id: "p" }) } as never);
    const exact = await at("?v=0123456789ab");
    expect([exact.status, exact.headers.get("content-type"), exact.headers.get("cache-control")]).toEqual([200, "image/png", "private, max-age=31536000, immutable"]);
    for (const q of ["?v=ffffffffffff", ""]) {
      const r = await at(q);
      expect([r.status, r.headers.get("location"), r.headers.get("cache-control")]).toEqual([302, "https://bucket/signed", "no-store"]);
    }
    vi.doUnmock("@/server/patterns");
    vi.doUnmock("@/server/storage");
  });

  it("a picture's link is kept while it's good", async () => {
    vi.resetModules();
    vi.doMock("@/server/storage", () => ({ assets: {} }));
    vi.doMock("@/server/pictures", async (orig) => ({ ...(await orig<typeof import("@/server/pictures")>()), pictureUrl: async () => "https://bucket/pic" }));
    const pictures = await import("./pictures/[id]/route");
    const r = await pictures.GET(new Request("http://x") as never, { params: Promise.resolve({ id: `img:${"a".repeat(32)}` }) } as never);
    expect([r.status, r.headers.get("cache-control")]).toEqual([200, "private, max-age=3000"]);
    vi.doUnmock("@/server/pictures");
    vi.doUnmock("@/server/storage");
  });
});
