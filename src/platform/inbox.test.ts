import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { INBOX_DB, INBOX_MAX_AGE, INBOX_STORE, type ShareEntry } from "@/core/inbox/inbox";
import { sweep, take } from "./inbox";

/** What the service worker writes: an entry per share. */
function put(entry: ShareEntry): Promise<void> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(INBOX_DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(INBOX_STORE, { keyPath: "id" });
    r.onsuccess = () => {
      const tx = r.result.transaction(INBOX_STORE, "readwrite");
      tx.objectStore(INBOX_STORE).put(entry);
      tx.oncomplete = () => (r.result.close(), resolve());
      tx.onerror = () => reject(tx.error);
    };
  });
}
const entry = (id: string, at: number): ShareEntry => ({ id, at, files: [{ name: "storks.oxs", type: "application/octet-stream", blob: new Blob(["<chart/>"]) }] });

beforeEach(() => new Promise<void>((r) => { const q = indexedDB.deleteDatabase(INBOX_DB); q.onsuccess = q.onerror = () => r(); }));

describe("the inbox port (mobile 2.8)", () => {
  it("take gives the files once, then the entry is gone", async () => {
    await put(entry("a", Date.now()));
    const files = await take("a");
    expect(files.map((f) => [f.name, f.type, f.size])).toEqual([["storks.oxs", "application/octet-stream", 8]]);
    expect(await take("a")).toEqual([]);
  });

  it("nothing shared yet, an unknown id, an entry past a day: no files, and no error", async () => {
    expect(await take("none")).toEqual([]);
    await put(entry("old", Date.now() - INBOX_MAX_AGE - 1000));
    expect(await take("old")).toEqual([]);
  });

  it("sweep deletes what is over a day old and keeps the rest", async () => {
    await put(entry("old", 1000));
    await put(entry("new", Date.now()));
    await sweep(Date.now() + 10);
    expect(await take("old")).toEqual([]);
    expect((await take("new")).length).toBe(1);
  });
});
