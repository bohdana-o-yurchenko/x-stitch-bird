import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BUILT_IN_PRESETS, type UsesPreset } from "@/core/presets/presets";

/** The account, in memory: what /api/presets keeps. */
const cloud = vi.hoisted(() => ({ list: new Map<string, unknown>(), reachable: true }));
vi.mock("@/persistence/cloud/accountPresets", () => ({
  accountPresetApi: {
    list: async () => (cloud.reachable ? [...cloud.list.values()] : null),
    save: async (p: { id: string }) => (cloud.reachable ? (cloud.list.set(p.id, p), true) : false),
    remove: async (id: string) => (cloud.reachable ? cloud.list.delete(id) || true : false),
  },
}));
const { account } = await import("@/persistence/cloud/accountPatterns");
const lib = await import("./presetsLibrary");

function storage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
}
const settle = () => new Promise((r) => setTimeout(r, 0));
const names = (list: UsesPreset[]) => list.map((p) => p.name).sort();
const uses = BUILT_IN_PRESETS.everything;

beforeEach(() => {
  vi.stubGlobal("localStorage", storage());
  cloud.list.clear();
  cloud.reachable = true;
  account.signedIn = false;
});
afterEach(() => vi.unstubAllGlobals());

describe("your own presets, signed in and out (SPEC §15.64)", () => {
  it("signed out: kept in this browser only; a name is needed", async () => {
    expect(lib.savePreset(" ", uses)).toBeNull();
    lib.savePreset("Mine", uses);
    await settle();
    expect(cloud.list.size).toBe(0);
    expect(names(await lib.syncPresets())).toEqual(["Mine"]);
  });

  it("signed in: the account's come down, ones saved here signed out go up; a rename and a delete go at once", async () => {
    const here = lib.savePreset("Here", uses)!;
    cloud.list.set("own:there", { id: "own:there", name: "There", uses });
    account.signedIn = true;
    expect(names(await lib.syncPresets())).toEqual(["Here", "There"]);
    expect([...cloud.list.keys()].sort()).toEqual([here.id, "own:there"].sort());
    lib.renamePreset(here.id, "Renamed");
    await settle();
    expect((cloud.list.get(here.id) as UsesPreset).name).toBe("Renamed");
    lib.dropPreset("own:there");
    await settle();
    expect([...cloud.list.keys()]).toEqual([here.id]);
  });

  it("signing out: the account's leave this browser; ones never in the account stay", async () => {
    account.signedIn = true;
    cloud.list.set("own:there", { id: "own:there", name: "There", uses });
    await lib.syncPresets();
    account.signedIn = false;
    lib.savePreset("Here", uses);
    lib.forgetAccountPresets();
    expect(names(lib.savedPresets())).toEqual(["Here"]);
  });

  it("the last used: a built-in or one of mine that's still there", () => {
    expect(lib.lastPreset()).toBeNull();
    lib.rememberPreset("everything");
    expect(lib.lastPreset()).toBe("everything");
    const p = lib.savePreset("Mine", uses)!;
    lib.rememberPreset(p.id);
    expect(lib.lastPreset()).toBe(p.id);
    lib.dropPreset(p.id);
    expect(lib.lastPreset()).toBeNull();
    lib.rememberPreset("beads");
    expect(lib.lastPreset()).toBeNull();
  });
});
