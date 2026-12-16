import { describe, expect, it, vi } from "vitest";
import type { SpecialDef } from "@/core/pattern/types";

/*
 * One's own special stitches on the records (B68 step B, §7.1, §15.7): the guest's database signed out, the account's
 * signed in; the old localStorage copy read once; a guest's adopted at sign-in — the same drawing not twice — and the
 * guest's database emptied once the account has them.
 */

function storage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k), get length() { return data.size; }, key: (i: number) => [...data.keys()][i] ?? null, data };
}
const local = storage();
vi.stubGlobal("localStorage", local);

const { memoryServer, memoryStores } = await import("../../tests/support/memoryAccount");
const { accountSync } = await import("./sync/account");
const lib = await import("./specialsLibrary");

const tick = (id: string, x = 0): SpecialDef => ({ id, name: `Tick ${id}`, w: 1, h: 1, lines: [{ x1: x, y1: 0.5, x2: 0.5, y2: 1 }] });
const ids = (list: SpecialDef[]) => list.map((d) => d.id).sort();
const sync = async () => {
  for (let i = 0; i < 3; i++) await accountSync.get().engine!.sync();
};

describe("your own special stitches (SPEC §15.62, on the records)", () => {
  it("signed out: the old copy in this browser is read once into the guest's database, the key removed; new ones kept there", async () => {
    local.setItem("xbird.mySpecials", JSON.stringify([tick("own:old")]));
    await accountSync.use(null);
    expect(ids(await lib.syncLibrary())).toEqual(["own:old"]);
    expect(local.getItem("xbird.mySpecials")).toBeNull();
    lib.keepInLibrary(tick("own:a", 0.5));
    expect(ids(lib.savedLibrary())).toEqual(["own:a", "own:old"]);
    await vi.waitFor(async () => expect((await memoryStores.get("guest")!.load()).records).toHaveLength(2));
    expect(memoryServer.items("special").size).toBe(0);
  });

  it("signing in: the guest's are adopted — one the account has (the same drawing) isn't copied — and the guest's copy goes", async () => {
    memoryServer.push("special", "own:theirs", tick("own:theirs") as never, 0, ["seed"], "seed");
    // the guest's "own:old" is the same drawing as the account's: that one
    memoryServer.push("special", "own:same", { ...tick("own:same"), lines: tick("own:old").lines } as never, 0, ["seed2"], "seed");
    await accountSync.use("u1");
    await vi.waitFor(async () => {
      await sync();
      expect([...memoryServer.items("special").keys()].sort()).toEqual(["own:a", "own:same", "own:theirs"]);
    });
    await vi.waitFor(async () => expect((await memoryStores.get("guest")!.load()).records).toEqual([]));
    expect(ids(lib.savedLibrary())).toEqual(["own:a", "own:same", "own:theirs"]);
  });

  it("signed in: a change and a delete go to the account; one deleted on another device goes here too", async () => {
    lib.keepInLibrary({ ...tick("own:a"), name: "Renamed" });
    lib.dropFromLibrary("own:theirs");
    await vi.waitFor(async () => {
      await sync();
      expect(memoryServer.items("special").get("own:a")).toMatchObject({ name: "Renamed" });
      expect(memoryServer.items("special").has("own:theirs")).toBe(false);
    });
    memoryServer.push("special", "own:same", null, memoryServer.rows.get("special/own:same")!.rev, ["elsewhere"], "phone");
    await sync();
    expect(ids(lib.savedLibrary())).toEqual(["own:a"]);
  });

  it("signed in, an old copy's stitches the account already had (the synced list) aren't put again", async () => {
    local.setItem("xbird.mySpecials", JSON.stringify([tick("own:a"), tick("own:fresh", 1)]));
    local.setItem("xbird.mySpecialsSynced", JSON.stringify(["own:a"]));
    await accountSync.use("u2");
    await vi.waitFor(async () => {
      await sync();
      expect(local.getItem("xbird.mySpecials")).toBeNull();
      expect(memoryServer.items("special").get("own:a")).toMatchObject({ name: "Renamed" });
      expect(memoryServer.items("special").has("own:fresh")).toBe(true);
    });
  });
});
