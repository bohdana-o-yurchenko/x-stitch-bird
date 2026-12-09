import { describe, expect, it, vi } from "vitest";
import { emptyThread, type StashItem } from "@/core/stash/stash";
import type { Item } from "@/core/sync/rebase";

vi.mock("@/persistence", () => ({ account: { signedIn: true }, accountItems: () => ({}) }));

const { memoryServer } = await import("../../tests/support/memoryAccount");
// the account's stash before the file comes
for (const item of [
  { ...emptyThread("dmc:310"), skeins: 2 },
  { ...emptyThread("dmc:321"), skeins: 1, ordered: { skeins: 2 }, orderedAt: 5 },
  { ...emptyThread("dmc:666"), skeins: 3 },
  { id: "stash:fabric:a~1", what: "fabric", ref: "fabric:a", w: 35, h: 50 },
  { id: "stash:fabric:a~2", what: "fabric", ref: "fabric:a", w: 50, h: 70 },
] as StashItem[]) memoryServer.push("stash", item.id, item as unknown as Item, 0, [`seed-${item.id}`], "seed");
const { stashStore } = await import("./stash");
const { importStash } = await import("./stashFile");
const get = (id: string) => stashStore.get().items!.get(id);

describe("a stash file read in (BACKLOG)", () => {
  it("added to what's there; replaced — orders and pieces set aside stay; in parts; one Undo", async () => {
    stashStore.load("u1");
    await vi.waitFor(() => expect(stashStore.get().items).not.toBeNull());
    const file: StashItem[] = [{ ...emptyThread("dmc:310"), skeins: 1, metres: 2 }, { ...emptyThread("dmc:1"), skeins: 5 }];

    const add = await importStash(file, "add", ["thread"], new Set());
    expect(add.ok).toBe(true);
    expect(get("stash:dmc:310")).toMatchObject({ skeins: 3, metres: 2 });
    expect(get("stash:dmc:666")).toMatchObject({ skeins: 3 });
    await add.undo!();
    expect(get("stash:dmc:310")).toMatchObject({ skeins: 2, metres: 0 });
    expect(get("stash:dmc:1")).toBeUndefined();

    const piece: StashItem = { id: "stash:fabric:b~9", what: "fabric", ref: "fabric:b", w: 25, h: 35 };
    const rep = await importStash([...file, piece], "replace", ["thread", "fabric"], new Set(["stash:fabric:a~2"]));
    expect(get("stash:dmc:310")).toMatchObject({ skeins: 1, metres: 2 });
    expect(get("stash:dmc:666")).toBeUndefined();
    expect(get("stash:dmc:321")).toMatchObject({ skeins: 0, ordered: { skeins: 2 }, orderedAt: 5 });
    expect(get("stash:fabric:a~1")).toBeUndefined();
    expect(get("stash:fabric:a~2")).toBeDefined();
    expect(get("stash:fabric:b~9")).toBeDefined();
    await rep.undo!();
    expect(get("stash:dmc:666")).toMatchObject({ skeins: 3 });
    expect(get("stash:fabric:a~1")).toBeDefined();

    // a big file: all of it kept here at once (in parts), synced behind
    const many = Array.from({ length: 700 }, (_, i) => ({ ...emptyThread(`dmc:x${i}`), skeins: 1 }));
    expect((await importStash(many, "add", ["thread"], new Set())).ok).toBe(true);
    expect(get("stash:dmc:x699")).toMatchObject({ skeins: 1 });
  });
});
