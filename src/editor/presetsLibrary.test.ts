import { describe, expect, it, vi } from "vitest";
import { BUILT_IN_PRESETS } from "@/core/presets/presets";

/* One's own presets on the records (B68 step B): the guest's database signed out, the account's signed in; adopted. */

function storage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k), get length() { return data.size; }, key: (i: number) => [...data.keys()][i] ?? null };
}
const local = storage();
vi.stubGlobal("localStorage", local);

const { memoryServer } = await import("../../tests/support/memoryAccount");
const { accountSync } = await import("./sync/account");
const lib = await import("./presetsLibrary");
const uses = BUILT_IN_PRESETS.simple;
const sync = async () => {
  for (let i = 0; i < 3; i++) await accountSync.get().engine!.sync();
};

describe("your own presets (SPEC §15.64, on the records)", () => {
  it("signed out: kept in the guest's database; a name is needed; the old copy read once", async () => {
    local.setItem("xbird.myPresets", JSON.stringify([{ id: "own:old", name: "Old", uses }]));
    await accountSync.use(null);
    expect((await lib.syncPresets()).map((p) => p.name)).toEqual(["Old"]);
    expect(local.getItem("xbird.myPresets")).toBeNull();
    expect(lib.savePreset("", uses)).toBeNull();
    const p = lib.savePreset("Beaded", uses)!;
    expect(lib.savedPresets().map((x) => x.name)).toEqual(["Old", "Beaded"]);
    expect(lib.renamePreset(p.id, "Beads").map((x) => x.name)).toEqual(["Old", "Beads"]);
  });

  it("signing in: adopted into the account (the same preset not twice); a rename and a delete reach it", async () => {
    memoryServer.push("preset", "own:acc", { id: "own:acc", name: "Old", uses } as never, 0, ["seed"], "seed");
    await accountSync.use("u1");
    await vi.waitFor(async () => {
      await sync();
      expect([...memoryServer.items("preset").values()].map((p) => (p as unknown as { name: string }).name).sort()).toEqual(["Beads", "Old"]);
    });
    const beads = lib.savedPresets().find((p) => p.name === "Beads")!;
    lib.renamePreset(beads.id, "Beaded again");
    lib.dropPreset("own:acc");
    await vi.waitFor(async () => {
      await sync();
      expect([...memoryServer.items("preset").values()].map((p) => (p as unknown as { name: string }).name)).toEqual(["Beaded again"]);
    });
  });

  it("the last used: a built-in or one of mine that's still there (read as before, too)", () => {
    lib.rememberPreset("simple");
    expect(lib.lastPreset()).toBe("simple");
    local.setItem("xbird.lastPreset", JSON.stringify("simple"));
    expect(lib.lastPreset()).toBe("simple");
    lib.rememberPreset("own:gone");
    expect(lib.lastPreset()).toBeNull();
  });
});
