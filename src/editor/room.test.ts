import { beforeEach, describe, expect, it, vi } from "vitest";

/*
 * The account's room on this device (quick wins QW5): worked out from the last reading kept here, the account's list,
 * the new patterns waiting to go up and the pictures on their way — so the limits hold offline too.
 */

const MB = 1024 * 1024;
const h = vi.hoisted(() => ({
  signedIn: true,
  books: {} as Record<string, unknown>,
  local: [] as { id: string }[],
  images: new Set<string>(),
  usage: null as unknown,
}));

vi.mock("@/persistence", async () => {
  const { roomLedger } = await import("@/persistence/cloud/roomLedger");
  return {
    account: { get signedIn() { return h.signedIn; }, set signedIn(v: boolean) { h.signedIn = v; } },
    accountList: { get: () => h.books.accountList as Record<string, unknown> | undefined },
    accountRevs: { all: () => (h.books.accountRevs ?? {}) as Record<string, unknown> },
    accountUsageApi: { forget: () => {}, get: async () => h.usage },
    localImages: { get: async (id: string) => (h.images.has(id) ? new Blob(["x"]) : null) },
    localPatterns: { list: async () => h.local },
    patternBooks: { get: (k: string) => h.books[k], set: (k: string, v: unknown) => (v === undefined ? delete h.books[k] : (h.books[k] = v)) },
    patternEvents: { subscribe: () => () => {} },
    patternsReady: async () => {},
    roomLedger,
  };
});
vi.mock("@/persistence/local/patternDb", () => ({
  patternBooks: { get: (k: string) => h.books[k], set: (k: string, v: unknown) => (v === undefined ? delete h.books[k] : (h.books[k] = v)) },
}));

const { checkBytes, checkPattern, computeRoom, notePicture, room } = await import("./room");
const { roomLedger } = await import("@/persistence/cloud/roomLedger");

const reading = (o: Partial<{ patterns: number; photos: number; at: number }> = {}) => ({ patterns: 0, maxPatterns: 20, photos: 0, maxPhotos: 150 * MB, plan: "free", at: 1000, ...o });
const listOf = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`p${i}`, { id: `p${i}` }]));

beforeEach(() => {
  h.signedIn = true;
  h.books = {};
  h.local = [];
  h.images = new Set();
  h.usage = null;
  room.forget();
  vi.stubGlobal("navigator", { onLine: false });
});

describe("the room on this device (quick wins QW5)", () => {
  it("signed out: nothing is limited", async () => {
    h.signedIn = false;
    expect(await computeRoom()).toBeNull();
    expect(await checkPattern()).toEqual({ ok: true });
    expect(await checkBytes(10 ** 12)).toEqual({ ok: true });
  });

  it("offline at 20 of 20: a 21st is stopped", async () => {
    h.books.accountUsage = reading({ patterns: 20 });
    h.books.accountList = listOf(20);
    expect(await checkPattern()).toEqual({ ok: false, reason: "patterns", used: 20, max: 20 });
    expect((await computeRoom())!.local).toBe(true);
  });

  it("a new pattern made offline takes its place before it goes up: 19 + 1 waiting → the next is stopped", async () => {
    h.books.accountUsage = reading({ patterns: 19 });
    h.books.accountList = listOf(19);
    expect((await checkPattern()).ok).toBe(true);
    h.local = [{ id: "new1" }, { id: "p3" }];
    h.books.accountRevs = { new1: { rev: null, pending: true }, p3: { rev: 4, pending: true } };
    const r = (await computeRoom())!;
    expect(r).toMatchObject({ inAccount: 19, waiting: 1, patterns: 20 });
    expect((await checkPattern()).ok).toBe(false);
  });

  it("never read on this device: the plan's limits and what's here", async () => {
    h.local = [{ id: "a" }];
    h.books.accountRevs = { a: { rev: null, pending: true } };
    expect(await computeRoom()).toMatchObject({ patterns: 1, maxPatterns: 20, maxBytes: 150 * MB, checked: null, local: true });
  });

  it("pictures added offline count until a reading has them; the same picture twice counts once", async () => {
    h.books.accountUsage = reading({ photos: 140 * MB });
    notePicture("pic", 8 * MB);
    notePicture("pic", 8 * MB);
    expect((await computeRoom())!.bytes).toBe(148 * MB);
    // 148 + 4 = 152: within the 5 MB the last one may go over
    expect((await checkBytes(4 * MB)).ok).toBe(true);
    notePicture("pic2", 4 * MB);
    // now over: nothing more, however small
    expect(await checkBytes(1)).toMatchObject({ ok: false, reason: "space", used: 152 * MB });
    // one already counted is no more room
    expect((await checkBytes(4 * MB, "pic2")).ok).toBe(true);
  });

  it("a reading taken after the upload has it: not counted twice; one dropped here (never kept) goes", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    h.books.accountUsage = reading({ photos: 100 * MB, at: 1 });
    notePicture("sent", 10 * MB);
    notePicture("dropped", 7 * MB);
    h.images.add("sent");
    roomLedger.uploaded("sent", 5);
    expect((await computeRoom())!.bytes).toBe(117 * MB);
    h.usage = { patterns: 0, maxPatterns: 20, photos: 110 * MB, maxPhotos: 150 * MB, plan: "free" };
    await room.refresh(false, true);
    expect(roomLedger.entries()).toEqual([]);
    expect(room.get()).toMatchObject({ bytes: 110 * MB, local: false });
  });

  it("Pro's limits come with its reading", async () => {
    h.books.accountUsage = { ...reading({ patterns: 30 }), maxPatterns: 500, maxPhotos: 2048 * MB, plan: "pro" };
    h.books.accountList = listOf(30);
    expect((await checkPattern()).ok).toBe(true);
  });
});
