import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SpecialDef } from "@/core/pattern/types";

/** The account, in memory: what /api/specials keeps. */
const cloud = vi.hoisted(() => ({ list: new Map<string, unknown>(), reachable: true }));
vi.mock("@/persistence/cloud/accountSpecials", () => ({
  accountSpecialApi: {
    list: async () => (cloud.reachable ? [...cloud.list.values()] : null),
    save: async (d: { id: string }) => (cloud.reachable ? (cloud.list.set(d.id, d), true) : false),
    remove: async (id: string) => (cloud.reachable ? cloud.list.delete(id) || true : false),
  },
}));
const { account } = await import("@/persistence/cloud/accountPatterns");
const lib = await import("./specialsLibrary");

function storage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
}
const tick = (id: string, x = 0): SpecialDef => ({ id, name: `Tick ${id}`, w: 1, h: 1, lines: [{ x1: x, y1: 0.5, x2: 0.5, y2: 1 }] });
const settle = () => new Promise((r) => setTimeout(r, 0));
const names = (list: SpecialDef[]) => list.map((d) => d.id).sort();

beforeEach(() => {
  vi.stubGlobal("localStorage", storage());
  cloud.list.clear();
  cloud.reachable = true;
  account.signedIn = false;
});
afterEach(() => vi.unstubAllGlobals());

describe("your own special stitches, signed in and out (SPEC §15.62)", () => {
  it("signed out: kept in this browser only", async () => {
    lib.keepInLibrary(tick("own:a"));
    await settle();
    expect(cloud.list.size).toBe(0);
    expect(names(await lib.syncLibrary())).toEqual(["own:a"]);
  });

  it("signed in: the account's come down; ones drawn here signed out go up", async () => {
    lib.keepInLibrary(tick("own:here"));
    cloud.list.set("own:there", tick("own:there", 0.5));
    account.signedIn = true;
    expect(names(await lib.syncLibrary())).toEqual(["own:here", "own:there"]);
    expect([...cloud.list.keys()].sort()).toEqual(["own:here", "own:there"]);
  });

  it("signed in, a change or a delete goes to the account at once; one deleted on another device goes here too", async () => {
    account.signedIn = true;
    lib.keepInLibrary(tick("own:a"));
    lib.keepInLibrary(tick("own:b", 0.5));
    await settle();
    expect(cloud.list.size).toBe(2);
    lib.dropFromLibrary("own:a");
    await settle();
    expect([...cloud.list.keys()]).toEqual(["own:b"]);
    // deleted elsewhere
    cloud.list.delete("own:b");
    expect(await lib.syncLibrary()).toEqual([]);
  });

  it("the account out of reach: this browser's copy, untouched", async () => {
    lib.keepInLibrary(tick("own:a"));
    account.signedIn = true;
    cloud.reachable = false;
    expect(names(await lib.syncLibrary())).toEqual(["own:a"]);
  });

  it("signing out: the account's leave this browser; ones never in the account stay", async () => {
    account.signedIn = true;
    cloud.list.set("own:there", tick("own:there"));
    await lib.syncLibrary();
    account.signedIn = false;
    lib.keepInLibrary(tick("own:here", 0.5));
    lib.forgetAccountSpecials();
    expect(names(lib.savedLibrary())).toEqual(["own:here"]);
  });
});
