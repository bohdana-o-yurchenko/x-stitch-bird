import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SyncEngine } from "./engine";

/* B69 T4: the installed app's full download — it goes on after a failed batch, and never over unsent changes. */
const h = vi.hoisted(() => ({
  here: new Map<string, { at: number }>(),
  revs: new Map<string, { rev: number | null; pending?: boolean }>(),
  list: [] as { id: string; updatedAt: number }[],
  failBatches: 0,
  saved: [] as string[],
}));

vi.mock("@/persistence", () => ({
  account: { signedIn: false },
  accountPatternApi: {
    list: async () => h.list,
    batch: async (ids: string[]) => (h.failBatches > 0 ? (h.failBatches--, null) : { docs: ids.map((id) => ({ id, rev: 2, doc: { id } })), later: [], single: [], missing: [] }),
    get: async () => null,
    previewUrl: () => "",
  },
  accountPictureApi: { get: async () => null, download: async () => null },
  accountRevs: { get: (id: string) => h.revs.get(id) ?? null, set: (id: string, r: { rev: number }) => void h.revs.set(id, r) },
  createPersistence: () => ({ pictures: undefined }),
  localImages: { get: async () => null, put: async () => "", keepOnly: async () => {} },
  localPatterns: {
    list: async () => [...h.here].map(([id, p]) => ({ id, updatedAt: p.at })),
    save: async (doc: { id: string }, o: { at: number }) => (h.saved.push(doc.id), h.here.set(doc.id, { at: o.at }), { ok: true }),
  },
  patternBooks: { get: () => undefined, set: () => {} },
  patternsReady: async () => {},
  pictureIdsOf: () => [],
  syncManifest: async () => ({ seq: 0, records: { n: 0, bytes: 0 }, patterns: { n: 0, bytes: 0 }, pictures: { n: 0, bytes: 0 }, inProgress: [], recent: [] }),
}));

const { backfill } = await import("./backfill");
const engine = { status: () => ({ firstPull: false }), onStatus: () => () => {}, items: () => new Map() } as unknown as SyncEngine;
const ended = () => vi.waitFor(() => expect(["done", "failed"]).toContain(backfill.get().phase), { timeout: 10_000 });

beforeEach(() => {
  backfill.start(null, null);
  h.here.clear();
  h.revs.clear();
  h.saved = [];
  h.failBatches = 0;
  h.list = [{ id: "a", updatedAt: 10 }, { id: "b", updatedAt: 20 }];
});

describe("the full download", () => {
  it("a batch that keeps failing is counted, and Try again fetches only what isn't here", async () => {
    h.failBatches = 3;
    backfill.start("u", engine);
    await ended();
    expect(backfill.get()).toMatchObject({ phase: "failed", failed: 2 });
    expect(h.saved).toEqual([]);
    backfill.resume();
    await ended();
    expect(backfill.get()).toMatchObject({ phase: "done", failed: 0, fetched: 2 });
    h.saved = [];
    backfill.resume();
    await ended();
    expect(h.saved).toEqual([]);
  }, 20_000);

  it("never over a copy with changes the account hasn't had", async () => {
    h.here.set("a", { at: 1 });
    h.revs.set("a", { rev: 1, pending: true });
    backfill.start("u", engine);
    await ended();
    expect(h.saved).toEqual(["b"]);
    expect(h.here.get("a")).toEqual({ at: 1 });
  });
});
