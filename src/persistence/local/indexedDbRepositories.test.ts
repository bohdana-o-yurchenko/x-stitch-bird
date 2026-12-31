import { beforeEach, describe, expect, it, vi } from "vitest";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { blobToDataUrl, imageId } from "../blobs";
import type { RefWindowData, Snapshot } from "../ports";

/*
 * Stored data the user can't get back (SPEC §9.6, §11.4): reference windows, versions, images behind the chart and
 * the pictures themselves. Old records must still read, and nothing a record uses may ever be collected.
 */
function fakeStorage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k), data };
}

let storage: ReturnType<typeof fakeStorage>;
let refs: typeof import("./indexedDbRepositories");
let images: typeof import("./indexedDbImages");
let idb: typeof import("./indexedDb");

async function fresh(factory = new IDBFactory()) {
  vi.stubGlobal("indexedDB", factory);
  vi.stubGlobal("IDBKeyRange", IDBKeyRange);
  vi.resetModules();
  refs = await import("./indexedDbRepositories");
  images = await import("./indexedDbImages");
  idb = await import("./indexedDb");
}

beforeEach(async () => {
  vi.useRealTimers();
  storage = fakeStorage();
  vi.stubGlobal("localStorage", storage);
  await fresh();
});

const png = (n: number) => new Blob([new Uint8Array([137, 80, 78, 71, n, n + 1, n + 2])], { type: "image/png" });
const rect = { x: 0, y: 0, w: 4, h: 3 };
const window1 = (image: string, marks: string | null = null): RefWindowData => ({ image, marks, x: 10, y: 20, w: 300, h: 200 }) as unknown as RefWindowData;
const snap = (projectId: string, time: number): Snapshot => ({ projectId, time, reason: "manual", w: 5, h: 5, thumb: "", doc: {} }) as unknown as Snapshot;

describe("a hidden reference window (L15)", () => {
  it("is kept hidden; a record from before has no such field and reads as it was", async () => {
    const image = await images.indexedDbImageRepository.put(png(1));
    await refs.indexedDbReferenceRepository.save("p", [{ ...window1(image), hidden: true }, window1(image)]);
    const [hidden, old] = await refs.indexedDbReferenceRepository.load("p");
    expect(hidden).toHaveProperty("hidden", true);
    expect(old).not.toHaveProperty("hidden");
  });
});

describe("pictures in the image store", () => {
  it("stores a picture once, by what it contains, and gives it back", async () => {
    const a = await images.indexedDbImageRepository.put(png(1));
    expect(a).toBe(await imageId(png(1)));
    expect(await images.indexedDbImageRepository.put(png(1))).toBe(a);
    expect(await images.indexedDbImageRepository.put(png(2))).not.toBe(a);
    const back = await images.indexedDbImageRepository.get(a);
    expect(back && new Uint8Array(await back.arrayBuffer())).toEqual(new Uint8Array(await png(1).arrayBuffer()));
    expect(await images.indexedDbImageRepository.get("img:missing")).toBeNull();
  });

  it("data URLs from older storage move in; ids and nothing pass through", async () => {
    const url = await blobToDataUrl(png(3));
    const id = await images.storeIfDataUrl(url);
    expect(id).toBe(await imageId(png(3)));
    expect(await images.storeIfDataUrl(id)).toBe(id);
    expect(await images.storeIfDataUrl("")).toBeNull();
    expect(await images.storeIfDataUrl(null)).toBeNull();
    expect(await images.storeIfDataUrl(5)).toBeNull();
  });
});

describe("collecting pictures nothing uses", () => {
  const HOUR = 60 * 60_000;

  it("removes an old picture no record mentions, keeps every one a record uses, and keeps new ones whose record may be on its way", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(0);
    const inWindow = await images.indexedDbImageRepository.put(png(10));
    const inMarks = await images.indexedDbImageRepository.put(png(11));
    const inUnderlay = await images.indexedDbImageRepository.put(png(12));
    const inSource = await images.indexedDbImageRepository.put(png(13));
    const orphan = await images.indexedDbImageRepository.put(png(14));
    vi.setSystemTime(2 * HOUR);
    const fresh1 = await images.indexedDbImageRepository.put(png(15));

    await refs.indexedDbReferenceRepository.save("p1", [window1(inWindow, inMarks)]);
    await refs.indexedDbUnderlayRepository.save("p1", { image: inUnderlay, imageW: 100, imageH: 80, crop: { x: 0, y: 0, w: 100, h: 80 }, rect, opacity: 0.5, behind: false, visible: true, tool: "move", straighten: { source: inSource, sourceW: 100, sourceH: 80, corners: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }], cols: 4, rows: 3, at: { x: 0, y: 0 } } });

    await images.indexedDbImageRepository.collectGarbage();
    for (const id of [inWindow, inMarks, inUnderlay, inSource, fresh1]) expect(await images.indexedDbImageRepository.get(id), id).not.toBeNull();
    expect(await images.indexedDbImageRepository.get(orphan)).toBeNull();
  });

  it("a picture just under the grace period stays, one just over goes", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(0);
    const a = await images.indexedDbImageRepository.put(png(20));
    vi.setSystemTime(HOUR - 1);
    await images.indexedDbImageRepository.collectGarbage();
    expect(await images.indexedDbImageRepository.get(a)).not.toBeNull();
    vi.setSystemTime(HOUR + 1);
    await images.indexedDbImageRepository.collectGarbage();
    expect(await images.indexedDbImageRepository.get(a)).toBeNull();
  });

  it("a window deleted a moment ago can still be brought back: its picture and marks stay", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(0);
    const image = await images.indexedDbImageRepository.put(png(21)), marks = await images.indexedDbImageRepository.put(png(22));
    vi.setSystemTime(2 * HOUR);
    await images.indexedDbImageRepository.collectGarbage([window1(image, marks)]);
    for (const id of [image, marks]) expect(await images.indexedDbImageRepository.get(id)).not.toBeNull();
    await images.indexedDbImageRepository.collectGarbage();
    expect(await images.indexedDbImageRepository.get(image)).toBeNull();
  });

  it("a picture used by only one of two patterns stays until that one goes too", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(0);
    const shared = await images.indexedDbImageRepository.put(png(30));
    await refs.indexedDbReferenceRepository.save("a", [window1(shared)]);
    await refs.indexedDbReferenceRepository.save("b", [window1(shared)]);
    vi.setSystemTime(5 * HOUR);
    await refs.indexedDbReferenceRepository.save("a", []);
    await images.indexedDbImageRepository.collectGarbage();
    expect(await images.indexedDbImageRepository.get(shared)).not.toBeNull();
    await refs.indexedDbReferenceRepository.save("b", []);
    await images.indexedDbImageRepository.collectGarbage();
    expect(await images.indexedDbImageRepository.get(shared)).toBeNull();
  });
});

describe("reference windows", () => {
  it("saves and loads per pattern; an empty list clears the record", async () => {
    const id = await images.indexedDbImageRepository.put(png(40));
    expect(await refs.indexedDbReferenceRepository.save("p1", [window1(id)])).toEqual({ ok: true });
    expect(await refs.indexedDbReferenceRepository.load("p1")).toEqual([window1(id)]);
    expect(await refs.indexedDbReferenceRepository.load("p2")).toEqual([]);
    await refs.indexedDbReferenceRepository.save("p1", []);
    expect(await refs.indexedDbReferenceRepository.load("p1")).toEqual([]);
  });

  it("old windows kept as data URLs (`src`) move into the image store, once, and are saved that way", async () => {
    const url = await blobToDataUrl(png(41)), marks = await blobToDataUrl(png(42));
    await idb.run("refs", "readwrite", (s) => s.put([{ src: url, marks, x: 1, y: 2, w: 3, h: 4 }], "old"));
    const [w] = await refs.indexedDbReferenceRepository.load("old");
    expect(w!.image).toBe(await imageId(png(41)));
    expect(w!.marks).toBe(await imageId(png(42)));
    expect((w as unknown as { src?: string }).src).toBeUndefined();
    // stored in the new form now
    const stored = await idb.run<RefWindowData[]>("refs", "readonly", (s) => s.get("old"));
    expect(JSON.stringify(stored)).not.toContain("data:");
    expect(await images.indexedDbImageRepository.get(await imageId(png(41)))).not.toBeNull();
  });

  it("the very old localStorage copy is read once and removed", async () => {
    const url = await blobToDataUrl(png(43));
    storage.setItem("xbird.refs.legacy", JSON.stringify([{ src: url, x: 1, y: 2, w: 3, h: 4 }]));
    const loaded = await refs.indexedDbReferenceRepository.load("legacy");
    expect(loaded).toHaveLength(1);
    expect(storage.data.has("xbird.refs.legacy")).toBe(false);
    expect(await refs.indexedDbReferenceRepository.load("legacy")).toEqual(loaded);
  });

  it("a window without a picture is dropped, and unreadable old data gives none", async () => {
    await idb.run("refs", "readwrite", (s) => s.put([null, { x: 1, y: 2, w: 3, h: 4 }], "bad"));
    expect(await refs.indexedDbReferenceRepository.load("bad")).toEqual([]);
    storage.setItem("xbird.refs.junk", "{not json");
    expect(await refs.indexedDbReferenceRepository.load("junk")).toEqual([]);
  });
});

describe("images behind the chart", () => {
  const under = (image: string, source?: string) => ({
    image, imageW: 100, imageH: 80, crop: { x: 0, y: 0, w: 100, h: 80 }, rect, opacity: 0.5, behind: true, visible: true, tool: "move" as const,
    ...(source && { straighten: { source, sourceW: 100, sourceH: 80, corners: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }] as never, cols: 4, rows: 3, at: { x: 0, y: 0 } } }),
  });

  it("saves, loads and clears", async () => {
    const id = await images.indexedDbImageRepository.put(png(50));
    await refs.indexedDbUnderlayRepository.save("p1", under(id));
    expect(await refs.indexedDbUnderlayRepository.load("p1")).toMatchObject({ image: id, behind: true });
    await refs.indexedDbUnderlayRepository.save("p1", null);
    expect(await refs.indexedDbUnderlayRepository.load("p1")).toBeNull();
  });

  it("one stored with data URLs (picture and straighten source) moves into the image store", async () => {
    const a = await blobToDataUrl(png(51)), b = await blobToDataUrl(png(52));
    await idb.run("underlays", "readwrite", (s) => s.put(under(a, b), "old"));
    const u = await refs.indexedDbUnderlayRepository.load("old");
    expect(u!.image).toBe(await imageId(png(51)));
    expect(u!.straighten!.source).toBe(await imageId(png(52)));
    expect(JSON.stringify(await idb.run("underlays", "readonly", (s) => s.get("old")))).not.toContain("data:");
  });

  it("a damaged record reads as none instead of breaking the pattern", async () => {
    await idb.run("underlays", "readwrite", (s) => s.put({ image: 5 }, "bad"));
    expect(await refs.indexedDbUnderlayRepository.load("bad")).toBeNull();
  });
});

describe("versions", () => {
  it("lists a pattern's, newest first, without their files, and gets one in full", async () => {
    await refs.indexedDbSnapshotRepository.add(snap("a", 1));
    await refs.indexedDbSnapshotRepository.add(snap("a", 3));
    await refs.indexedDbSnapshotRepository.add(snap("a", 2));
    await refs.indexedDbSnapshotRepository.add(snap("b", 9));
    const list = await refs.indexedDbSnapshotRepository.list("a");
    expect(list.map((s) => s.time)).toEqual([3, 2, 1]);
    expect(list[0]).not.toHaveProperty("doc");
    expect((await refs.indexedDbSnapshotRepository.get("a", 2))?.time).toBe(2);
    expect(await refs.indexedDbSnapshotRepository.get("a", 99)).toBeNull();
  });

  it("removes only the ones named", async () => {
    for (const t of [1, 2, 3]) await refs.indexedDbSnapshotRepository.add(snap("a", t));
    await refs.indexedDbSnapshotRepository.add(snap("b", 2));
    await refs.indexedDbSnapshotRepository.removeMany([]);
    await refs.indexedDbSnapshotRepository.removeMany([["a", 2], ["a", 3]]);
    expect((await refs.indexedDbSnapshotRepository.list("a")).map((s) => s.time)).toEqual([1]);
    expect((await refs.indexedDbSnapshotRepository.list("b")).map((s) => s.time)).toEqual([2]);
  });
});

describe("the old stitchwork database (B68 step D, R3)", () => {
  async function oldDb(factory: IDBFactory, version: number, fill: Record<string, [IDBValidKey, unknown][]>) {
    await new Promise<void>((done, fail) => {
      const req = factory.open("stitchwork", version);
      req.onupgradeneeded = () => Object.keys(fill).forEach((s) => req.result.createObjectStore(s));
      req.onsuccess = () => {
        const tx = req.result.transaction(Object.keys(fill), "readwrite");
        for (const [s, rows] of Object.entries(fill)) for (const [k, v] of rows) tx.objectStore(s).put(v, k);
        tx.oncomplete = () => (req.result.close(), done());
        tx.onerror = () => fail(tx.error);
      };
    });
  }
  const names = async (factory: IDBFactory) => (await factory.databases()).map((d) => d.name).sort();

  /** The next load, 31 days after the last copy. */
  async function aMonthLater(factory: IDBFactory) {
    const now = Date.now();
    const spy = vi.spyOn(Date, "now").mockReturnValue(now + 31 * 24 * 3600 * 1000);
    await fresh(factory);
    await idb.openDb();
    spy.mockRestore();
  }

  it("is moved into the owner's database — version 1's reference windows too — checked, recorded, deleted a month later", async () => {
    const factory = new IDBFactory();
    await oldDb(factory, 1, { refs: [["p1", [{ image: "img:keep", marks: null, x: 1, y: 2, w: 3, h: 4 }]]] });
    storage.setItem("xbird.accountRevs", JSON.stringify({ p1: { rev: 3 } }));
    storage.setItem("xbird.editedPattern", "p1");
    await fresh(factory);
    expect(await refs.indexedDbReferenceRepository.load("p1")).toEqual([{ image: "img:keep", marks: null, x: 1, y: 2, w: 3, h: 4 }]);
    const db = await idb.openDb();
    expect(db.name).toBe("xbird-guest");
    expect([...db.objectStoreNames].sort()).toEqual(["drafts", "images", "meta", "outbox", "patternMeta", "patterns", "problems", "records", "refs", "snaps", "underlays"]);
    const pdb = await import("./patternDb");
    expect(pdb.patternBooks.get("accountRevs")).toEqual({ p1: { rev: 3 } });
    expect(pdb.patternBooks.get("editedPattern")).toBe("p1");
    // the old keys read once and removed; the old database kept a month more
    expect(storage.getItem("xbird.accountRevs")).toBeNull();
    expect(storage.getItem("xbird.editedPattern")).toBeNull();
    expect(await names(factory)).toEqual(["stitchwork", "xbird-guest"]);
    await aMonthLater(factory);
    expect(await names(factory)).toEqual(["xbird-guest"]);
  });

  it("v5 with a pattern and a picture goes to the person signed in here last; each picture the same size", async () => {
    const factory = new IDBFactory();
    const blob = new Blob(["a photo of some size"], { type: "image/jpeg" });
    await oldDb(factory, 5, { refs: [], snaps: [], underlays: [], images: [["img:1", { blob, created: 1 }]], patterns: [["p1", { id: "p1" }]], patternMeta: [["p1", { id: "p1", name: "Bird" }]], drafts: [] });
    storage.setItem("xbird.lastUser", "u1");
    await fresh(factory);
    expect((await images.indexedDbImageRepository.get("img:1"))?.size).toBe(blob.size);
    expect((await idb.openDb()).name).toBe("xbird-u-u1");
    await aMonthLater(factory);
    expect(await names(factory)).toEqual(["xbird-u-u1"]);
  });

  it("interrupted (the copy didn't check out): the old database stays, and it's moved on the next load", async () => {
    const factory = new IDBFactory();
    await oldDb(factory, 5, { refs: [], snaps: [], underlays: [], images: [], patterns: [["p1", { id: "p1" }]], patternMeta: [], drafts: [] });
    const real = factory.open.bind(factory);
    // the first time, the new database can't be written to: the move fails half-way
    let broken = true;
    vi.spyOn(factory, "open").mockImplementation((name: string, v?: number) => {
      const r = real(name, v);
      if (broken && name === "xbird-guest") r.addEventListener("success", () => {
        const db = r.result, tx = db.transaction.bind(db);
        db.transaction = ((s: string[], m: IDBTransactionMode) => {
          const t = tx(s, m);
          if (m === "readwrite" && broken) queueMicrotask(() => t.abort());
          return t;
        }) as typeof db.transaction;
      });
      return r;
    });
    await fresh(factory);
    await idb.openDb();
    expect(await names(factory)).toContain("stitchwork");
    broken = false;
    await fresh(factory);
    expect(await idb.run("patterns", "readonly", (s) => s.get("p1"))).toEqual({ id: "p1" });
    await aMonthLater(factory);
    expect(await names(factory)).toEqual(["xbird-guest"]);
  });

  it("what's written there after the move comes in, the newer winning; what was changed or deleted here stays so (B69 M1)", async () => {
    const factory = new IDBFactory();
    const entry = (id: string, name: string, updatedAt: number): [string, unknown] => [id, { id, name, updatedAt }];
    await oldDb(factory, 5, { refs: [], snaps: [], underlays: [], images: [], patterns: [["a", { v: 1 }], ["b", { v: 1 }], ["c", { v: 1 }]], patternMeta: [entry("a", "a", 10), entry("b", "b", 10), entry("c", "c", 10)], drafts: [] });
    await fresh(factory);
    // here: b deleted, c drawn on
    await idb.run("patterns", "readwrite", (s) => s.delete("b"));
    await idb.run("patternMeta", "readwrite", (s) => s.delete("b"));
    await idb.run("patterns", "readwrite", (s) => s.put({ v: "here" }, "c"));
    await idb.run("patternMeta", "readwrite", (s) => s.put({ id: "c", updatedAt: 30 }, "c"));
    // the old tab: a drawn on after the move, c too — but earlier than here
    await new Promise<void>((resolve) => {
      const r = factory.open("stitchwork");
      r.onsuccess = () => {
        const tx = r.result.transaction(["patterns", "patternMeta"], "readwrite");
        for (const [id, at] of [["a", 20], ["c", 20]] as const) {
          tx.objectStore("patterns").put({ v: "old tab" }, id);
          tx.objectStore("patternMeta").put({ id, updatedAt: at }, id);
        }
        tx.oncomplete = () => (r.result.close(), resolve());
      };
    });
    await fresh(factory);
    const get = (id: string) => idb.run("patterns", "readonly", (s) => s.get(id));
    expect([await get("a"), await get("b"), await get("c")]).toEqual([{ v: "old tab" }, undefined, { v: "here" }]);
  });

  it("the patterns follow who uses this browser: signing in takes the guest's along, signing out what's left", async () => {
    const factory = new IDBFactory();
    await fresh(factory);
    const pdb = await import("./patternDb");
    await idb.run("patterns", "readwrite", (s) => s.put({ id: "g" }, "g"));
    pdb.patternBooks.set("editedPattern", "g");
    await pdb.setPatternOwner("u1");
    expect((await idb.openDb()).name).toBe("xbird-u-u1");
    expect(await idb.run("patterns", "readonly", (s) => s.get("g"))).toEqual({ id: "g" });
    expect(pdb.patternBooks.get("editedPattern")).toBe("g");
    await pdb.setPatternOwner(null);
    expect(await idb.run("patterns", "readonly", (s) => s.getAllKeys())).toEqual(["g"]);
    pdb.resetPatternDb();
    await pdb.setPatternOwner("u1");
    // the account's database kept nothing of it once signed out
    expect(await idb.run("patterns", "readonly", (s) => s.getAllKeys())).toEqual(["g"]);
    expect((await idb.openDb()).name).toBe("xbird-u-u1");
  });
});

describe("the session ended without Sign out (B69 M2)", () => {
  it("the account's patterns stay in its database; ones only here — and their pictures — go to whoever is here", async () => {
    const factory = new IDBFactory();
    await fresh(factory);
    const pdb = await import("./patternDb");
    await pdb.setPatternOwner("u1");
    for (const id of ["theirs", "here"]) {
      await idb.run("patterns", "readwrite", (s) => s.put({ id }, id));
      await idb.run("patternMeta", "readwrite", (s) => s.put({ id }, id));
      await idb.run("refs", "readwrite", (s) => s.put([{ image: `img:${id}` }], id));
      await idb.run("images", "readwrite", (s) => s.put({ blob: new Blob([id]), created: 1 }, `img:${id}`));
    }
    pdb.patternBooks.set("accountRevs", { theirs: { rev: 2 }, here: { rev: null, pending: true } });
    pdb.patternBooks.set("accountList", { theirs: { id: "theirs" } });
    await idb.run("drafts", "readwrite", (s) => s.put({ savedAt: 1, doc: { id: "theirs" } }, "current"));
    storage.setItem("xbird.current", JSON.stringify({ savedAt: 2, doc: { id: "theirs", name: "drawn last" } }));
    const keys = async (store: "patterns" | "images" | "drafts") => idb.run("" + store as typeof store, "readonly", (s) => s.getAllKeys());

    await pdb.setPatternOwner(null);
    expect([await keys("patterns"), await keys("images"), await keys("drafts")]).toEqual([["here"], ["img:here"], []]);
    expect(storage.getItem("xbird.current")).toBeNull();
    expect(pdb.patternBooks.get("accountList")).toBeUndefined();

    await pdb.setPatternOwner("u2");
    expect(await keys("patterns")).toEqual(["here"]);
    await pdb.setPatternOwner(null);
    await pdb.setPatternOwner("u1");
    expect(await idb.run("patterns", "readonly", (s) => s.get("theirs"))).toEqual({ id: "theirs" });
    // nothing lost of it: the drawing saved last is its draft
    expect(await idb.run("drafts", "readonly", (s) => s.get("current"))).toMatchObject({ doc: { name: "drawn last" } });
  });
});

describe("the owner told by the session after the hint was overwritten", () => {
  it("moves from who was here before (the guest), not from the hint just written", async () => {
    const factory = new IDBFactory();
    await fresh(factory);
    await idb.run("patterns", "readwrite", (s) => s.put({ id: "g" }, "g"));
    const pdb = await import("./patternDb");
    pdb.resetPatternDb();
    // a new page: the session settled, lastUser already says u1
    storage.setItem("xbird.lastUser", "u1");
    await pdb.setPatternOwner("u1", null);
    expect((await idb.openDb()).name).toBe("xbird-u-u1");
    expect(await idb.run("patterns", "readonly", (s) => s.getAllKeys())).toEqual(["g"]);
  });
});

describe("opened from the hint after the session overwrote it", () => {
  it("still moves from who was here before", async () => {
    const factory = new IDBFactory();
    await fresh(factory);
    await idb.run("patterns", "readwrite", (s) => s.put({ id: "g" }, "g"));
    const pdb = await import("./patternDb");
    pdb.resetPatternDb();
    storage.setItem("xbird.lastUser", "u1");
    // something read the patterns in between (opened for the hint: u1)
    expect((await idb.openDb()).name).toBe("xbird-u-u1");
    await pdb.setPatternOwner("u1", null);
    expect(await idb.run("patterns", "readonly", (s) => s.getAllKeys())).toEqual(["g"]);
  });
});
