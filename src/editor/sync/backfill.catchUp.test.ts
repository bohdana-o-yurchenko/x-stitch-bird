import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SyncEngine } from "./engine";

/* Issue 0 (v3.0 bugs): a save of one's own, come back from the account, starts no download; "everything is here" is said once. */
const h = vi.hoisted(() => ({
  here: new Map<string, { at: number }>(),
  revs: new Map<string, { rev: number | null; pending?: boolean }>(),
  books: new Map<string, unknown>(),
  list: [] as { id: string; rev?: number; updatedAt: number; hasPreview?: boolean; previewVersion?: string }[],
  saved: [] as string[],
}));

vi.mock("@/persistence", () => ({
  account: { signedIn: false },
  accountPatternApi: {
    list: async () => h.list,
    batch: async (ids: string[]) => ({ docs: ids.map((id) => ({ id, rev: 2, doc: { id } })), later: [], single: [], missing: [] }),
    get: async () => null,
    previewUrl: (id: string, v: string) => `/api/patterns/${id}/preview?v=${v}`,
  },
  accountPictureApi: { get: async () => null, download: async () => null },
  accountRevs: { get: (id: string) => h.revs.get(id) ?? null, set: (id: string, r: { rev: number }) => void h.revs.set(id, r) },
  createPersistence: () => ({ pictures: undefined }),
  localImages: { get: async () => null, put: async () => "", keepOnly: async () => {} },
  localPatterns: {
    list: async () => [...h.here].map(([id, p]) => ({ id, updatedAt: p.at })),
    save: async (doc: { id: string }, o: { at: number }) => (h.saved.push(doc.id), h.here.set(doc.id, { at: o.at }), { ok: true }),
  },
  patternBooks: { get: (k: string) => h.books.get(k), set: (k: string, v: unknown) => void h.books.set(k, v) },
  patternsReady: async () => {},
  pictureIdsOf: () => [],
  syncManifest: async () => ({ seq: 0, records: { n: 0, bytes: 0 }, patterns: { n: 0, bytes: 0 }, pictures: { n: 0, bytes: 0 }, inProgress: [], recent: [] }),
}));

const { backfill } = await import("./backfill");
const engine = { status: () => ({ firstPull: false }), onStatus: () => () => {}, items: () => new Map() } as unknown as SyncEngine;
const ended = () => vi.waitFor(() => expect(["done", "failed"]).toContain(backfill.get().phase), { timeout: 10_000 });
const run = async () => {
  backfill.start("u", engine);
  await ended();
  return backfill.get();
};

beforeEach(() => {
  backfill.start(null, null);
  h.here.clear();
  h.revs.clear();
  h.books.clear();
  h.saved = [];
  h.list = [{ id: "a", rev: 1, updatedAt: 10 }, { id: "b", rev: 1, updatedAt: 20 }];
});
afterEach(() => vi.unstubAllGlobals());

describe("the full download after the first", () => {
  it("is said done once: the first time everything came, not on the runs that only catch up", async () => {
    expect(await run()).toMatchObject({ phase: "done", fetched: 2, first: true });
    h.list = [...h.list, { id: "c", rev: 1, updatedAt: 30 }];
    expect(await run()).toMatchObject({ phase: "done", fetched: 1, first: false });
  }, 20_000);

  it("this device's own save, stamped later by the account, isn't fetched again", async () => {
    // saved here at 5 as revision 3; the account stamped it 9
    h.here.set("a", { at: 5 });
    h.revs.set("a", { rev: 3 });
    h.here.set("b", { at: 20 });
    h.list = [{ id: "a", rev: 3, updatedAt: 9 }, { id: "b", rev: 1, updatedAt: 20 }];
    expect(await run()).toMatchObject({ phase: "done", fetched: 0 });
    expect(h.saved).toEqual([]);
  }, 20_000);

  it("a thumbnail the app has kept already counts as here, not fetched", async () => {
    h.here.set("a", { at: 10 });
    h.here.set("b", { at: 20 });
    h.list = [{ id: "a", rev: 1, updatedAt: 10, hasPreview: true, previewVersion: "v1" }, { id: "b", rev: 1, updatedAt: 20, hasPreview: true, previewVersion: "v2" }];
    const kept = new Set(["https://app.test/api/patterns/a/preview?v=v1"]);
    const fetched: string[] = [];
    vi.stubGlobal("navigator", { onLine: true, serviceWorker: { controller: {} } });
    vi.stubGlobal("location", { href: "https://app.test/en/editor" });
    vi.stubGlobal("caches", { open: async () => ({ match: async (url: string) => (kept.has(url) ? new Response("png") : undefined) }) });
    vi.stubGlobal("fetch", async (url: string) => (fetched.push(url), new Response("png")));
    expect(await run()).toMatchObject({ phase: "done", fetched: 1 });
    expect(fetched).toEqual(["/api/patterns/b/preview?v=v2"]);
  }, 20_000);
});
