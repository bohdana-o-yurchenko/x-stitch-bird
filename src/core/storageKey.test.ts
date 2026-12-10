import { describe, expect, it } from "vitest";
import { keyClass, MIGRATE_KEYS_BOOT_SCRIPT, migrateKeys, registeredKeys, storageKey, storedNames } from "./storageKey";

/* B68 R2: the storage key registry, and old `stitchwork.*` keys moved to `xbird.*` on every load. */

/** A Storage in memory; `room` bytes in all (keys and values), as a full quota throws. */
function memory(room = Infinity): Storage {
  const m = new Map<string, string>();
  const used = () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      const before = m.get(k);
      if (used() - (before === undefined ? 0 : k.length + before.length) + k.length + v.length > room) throw new DOMException("full", "QuotaExceededError");
      m.set(k, v);
    },
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
}
const entries = (s: Storage) => Object.fromEntries(Array.from({ length: s.length }, (_, i) => [s.key(i)!, s.getItem(s.key(i)!)]));

describe("migrateKeys", () => {
  it("moves every old key to its new name, and leaves others alone", () => {
    const s = memory();
    s.setItem("stitchwork.theme", "dark");
    s.setItem("stitchwork.tipSeen.underlay", "1");
    s.setItem("other.thing", "x");
    s.setItem("stitchwork.", "junk with no name");
    migrateKeys(s);
    expect(entries(s)).toEqual({ "xbird.theme": "dark", "xbird.tipSeen.underlay": "1", "other.thing": "x", "stitchwork.": "junk with no name" });
  });

  it("never overwrites a newer twin; the old one just goes", () => {
    const s = memory();
    s.setItem("xbird.mode", "stitch");
    s.setItem("stitchwork.mode", "design");
    migrateKeys(s);
    expect(entries(s)).toEqual({ "xbird.mode": "stitch" });
  });

  it("keeps the draft saved later, whichever name it has (a tab from before the move still drawing — B69 M1)", () => {
    const s = memory(), draft = (savedAt: number, name: string) => JSON.stringify({ savedAt, doc: { name } });
    s.setItem("xbird.current", draft(1, "moved"));
    s.setItem("stitchwork.current", draft(2, "drawn since"));
    migrateKeys(s);
    expect(entries(s)).toEqual({ "xbird.current": draft(2, "drawn since") });
    s.setItem("stitchwork.current", draft(1, "older"));
    migrateKeys(s);
    expect(entries(s)).toEqual({ "xbird.current": draft(2, "drawn since") });
  });

  it("is idempotent", () => {
    const s = memory();
    s.setItem("stitchwork.sideWidth", "400");
    migrateKeys(s);
    const once = entries(s);
    migrateKeys(s);
    expect(entries(s)).toEqual(once);
  });

  it("survives a full quota: the new name is shorter, so it fits where the old one was", () => {
    const big = "x".repeat(100);
    const s = memory("stitchwork.current".length + big.length + "stitchwork.theme".length + 4);
    s.setItem("stitchwork.current", big);
    s.setItem("stitchwork.theme", "dark");
    expect(() => migrateKeys(s)).not.toThrow();
    expect(entries(s)).toEqual({ "xbird.current": big, "xbird.theme": "dark" });
  });

  it("no room at all: the old key is kept, to move on a later load", () => {
    const s = memory();
    s.setItem("stitchwork.theme", "dark");
    const full = { ...s, get length() { return s.length; }, key: s.key, getItem: s.getItem, removeItem: s.removeItem, clear: s.clear, setItem: (k: string, v: string) => (k.startsWith("xbird.") ? (() => { throw new DOMException("full", "QuotaExceededError"); })() : s.setItem(k, v)) } as Storage;
    migrateKeys(full);
    expect(entries(s)).toEqual({ "stitchwork.theme": "dark" });
  });

  it("the boot script is the same function, and works as a string in the page", () => {
    const local = memory(), session = memory();
    local.setItem("stitchwork.theme", "dark");
    session.setItem("stitchwork.projectsScroll", "120");
    new Function("localStorage", "sessionStorage", MIGRATE_KEYS_BOOT_SCRIPT)(local, session);
    expect(entries(local)).toEqual({ "xbird.theme": "dark" });
    expect(entries(session)).toEqual({ "xbird.projectsScroll": "120" });
  });
});

describe("the key registry", () => {
  it("names are stored under xbird.", () => expect(storageKey("theme")).toBe("xbird.theme"));

  it("knows each name's class, families too; nothing else", () => {
    expect(keyClass("theme")).toBe("boot");
    expect(keyClass("fold.patterns")).toBe("setting");
    expect(keyClass("tipSeen.underlay")).toBe("seen");
    expect(keyClass("fold.")).toBeNull();
    expect(keyClass("myStash")).toBeNull();
  });

  it("legacy names are only those that leave for the local database (step B) — no new one", () => {
    expect(registeredKeys().filter(([, c]) => c === "legacy").map(([n]) => n).sort()).toEqual(
      // the person's data has moved to the local database (B68 step B); patterns' bookkeeping moves in step D
      ["accountRevs", "editedPattern", "pictureSync", "refs.*"].sort(),
    );
  });

  it("storedNames lists the app's keys only", () => {
    const s = memory();
    s.setItem("xbird.theme", "dark");
    s.setItem("stitchwork.mode", "stitch");
    s.setItem("x", "y");
    expect(storedNames(s)).toEqual(["theme"]);
  });
});
