// B68 step D (R3): the old `stitchwork` database — a pattern and its picture — moved into the per-owner database on
// load, checked, and deleted after a month with nothing new in it; the old bookkeeping keys read once and removed.
import { expect, test, type Page } from "@playwright/test";
import { openEditor } from "./helpers";

const databases = (page: Page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));
/** The record of the last copy, made 31 days older. */
const aMonthLater = (page: Page) => page.evaluate(async () => {
  const db = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open("xbird-guest"); r.onsuccess = () => ok(r.result); });
  const tx = db.transaction("meta", "readwrite"), meta = tx.objectStore("meta"), q = meta.get("stitchworkMoved");
  q.onsuccess = () => meta.put({ ...q.result, at: q.result.at - 31 * 24 * 3600 * 1000 }, "stitchworkMoved");
  await new Promise((ok) => (tx.oncomplete = ok));
  db.close();
});

test("a stitchwork v5 database: its pattern and picture moved, the old keys gone, the database a month later", async ({ page }) => {
  await openEditor(page);
  await page.goto("/en/privacy");
  const size = await page.evaluate(async () => {
    for (const name of ["stitchwork", "xbird-guest"]) await new Promise((r) => { const q = indexedDB.deleteDatabase(name); q.onsuccess = q.onerror = q.onblocked = r; });
    const blob = await (await fetch("/icon.svg")).blob();
    const db = await new Promise<IDBDatabase>((ok, ko) => {
      const r = indexedDB.open("stitchwork", 5);
      r.onupgradeneeded = () => ["refs", "snaps", "underlays", "images", "patterns", "patternMeta", "drafts"].forEach((s) => r.result.createObjectStore(s));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    await new Promise((ok) => {
      const tx = db.transaction(["images", "refs"], "readwrite");
      tx.objectStore("images").put({ blob, created: 1 }, "img:old");
      tx.objectStore("refs").put([{ id: "w", image: "img:old", marks: null, x: 0, y: 0, w: 10, h: 10 }], "p-old");
      tx.oncomplete = ok;
    });
    db.close();
    localStorage.setItem("xbird.editedPattern", "p-old");
    return blob.size;
  });
  await page.goto("/en/editor");
  await expect(page.locator("[data-entry]").first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("xbird.editedPattern"))).toBeNull();
  const moved = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open("xbird-guest"); r.onsuccess = () => ok(r.result); });
    const get = <T,>(s: string, k: string) => new Promise<T>((ok) => { const q = db.transaction(s).objectStore(s).get(k); q.onsuccess = () => ok(q.result as T); });
    const img = await get<{ blob: Blob }>("images", "img:old");
    const refs = await get<unknown[]>("refs", "p-old");
    const flag = await get<{ counts: Record<string, number> }>("meta", "stitchworkMoved");
    const edited = await get<string>("meta", "editedPattern");
    db.close();
    return { size: img?.blob.size, refs: refs?.length, counts: flag?.counts, edited, key: localStorage.getItem("xbird.editedPattern") };
  });
  expect(moved).toEqual({ size, refs: 1, counts: { refs: 1, snaps: 0, underlays: 0, images: 1, patterns: 0, patternMeta: 0, drafts: 0 }, edited: "p-old", key: null });
  expect(await databases(page)).toContain("stitchwork");
  await aMonthLater(page);
  await page.goto("/en/editor");
  await expect.poll(() => databases(page)).not.toContain("stitchwork");
});

// B69 M1: a tab from before the move (v2.5.1: no `versionchange` handler) is still open and drawing, signed out
test("what an old tab writes after the move is kept: copied again, the newer wins, deleted only a month after the last", async ({ page, context }) => {
  await openEditor(page);
  const old = await context.newPage();
  await old.goto("/en/privacy");
  const write = (name: string) => old.evaluate(async (name) => {
    const at = Date.now();
    const w = window as unknown as { old?: IDBDatabase };
    w.old ??= await new Promise<IDBDatabase>((ok, ko) => {
      const r = indexedDB.open("stitchwork", 5);
      r.onupgradeneeded = () => ["refs", "snaps", "underlays", "images", "patterns", "patternMeta", "drafts"].forEach((s) => r.result.createObjectStore(s));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
    await new Promise((ok) => {
      const tx = w.old!.transaction(["patterns", "patternMeta", "drafts", "refs"], "readwrite");
      const doc = { id: "p-old", name, w: 10, h: 10 };
      tx.objectStore("patterns").put(doc, "p-old");
      tx.objectStore("patternMeta").put({ ...doc, updatedAt: at }, "p-old");
      tx.objectStore("drafts").put({ savedAt: at, doc }, "current");
      tx.objectStore("refs").put([{ id: name }], "p-old");
      tx.oncomplete = ok;
    });
    localStorage.setItem("stitchwork.current", JSON.stringify({ savedAt: at, doc: { id: "p-old", name, w: 10, h: 10 } }));
  }, name);
  const here = () => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open("xbird-guest"); r.onsuccess = () => ok(r.result); });
    const get = <T,>(s: string, k: string) => new Promise<T | undefined>((ok) => { const q = db.transaction(s).objectStore(s).get(k); q.onsuccess = () => ok(q.result as T); });
    const out = { pattern: (await get<{ name: string }>("patterns", "p-old"))?.name, refs: (await get<{ id: string }[]>("refs", "p-old"))?.[0]?.id };
    db.close();
    return out;
  });
  await write("first");
  await page.goto("/en/editor");
  await expect.poll(here).toEqual({ pattern: "first", refs: "first" });
  // the old tab goes on drawing
  await write("drawn after the move");
  await page.goto("/en/editor");
  await expect.poll(here).toEqual({ pattern: "drawn after the move", refs: "drawn after the move" });
  await write("the last strokes");
  await old.close();
  await page.goto("/en/editor");
  await expect.poll(here).toEqual({ pattern: "the last strokes", refs: "the last strokes" });
  expect(await databases(page)).toContain("stitchwork");
});
