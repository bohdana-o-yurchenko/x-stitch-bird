import { describe, expect, it, vi } from "vitest";
import { exactly, type BeadStash, type StashItem, type ThreadStash } from "@/core/stash/stash";

vi.mock("@/persistence", () => ({ account: { signedIn: true }, accountPictureApi: {} }));
vi.mock("@/persistence/blobs", () => ({ imageId: async () => "img:x" }));
vi.mock("@/platform/images", () => ({}));

const { memoryServer } = await import("../../tests/support/memoryAccount");
const { accountSync } = await import("./sync/account");
const { stashStore } = await import("./stash");
const { snapshot } = await import("./projects");
const sync = async () => {
  for (let i = 0; i < 3; i++) await accountSync.get().engine!.sync();
};
const id = "stash:dmc:310", dmc = { brand: "DMC" };
const now = () => stashStore.get().items!.get(id) as Extract<StashItem, { what: "thread" }>;

/** An amount slid to or typed, as the row does it (ui/stash/useStockRows): the entry put whole, and its Undo. */
async function setExactly(item: ThreadStash | BeadStash, part: "whole" | "part", n: number, e: typeof dmc) {
  const undo = snapshot({ stash: [item.id] });
  return (await stashStore.put(exactly(item, part, n, e).item)) ? undo : null;
}

describe("a colour's stash set to exactly so much (redesign L6)", () => {
  it("skeins alone, then the metres beside them; Undo goes back to what was; on the account as here", async () => {
    stashStore.load("u1");
    await vi.waitFor(() => expect(stashStore.get().items).not.toBeNull());
    await stashStore.put({ id, what: "thread", ref: "dmc:310", skeins: 3, metres: 2.5 });
    const undo = await setExactly(now(), "whole", 5, dmc);
    expect(now()).toMatchObject({ skeins: 5, metres: 0 });
    await setExactly(now(), "part", 4, dmc);
    expect(now()).toMatchObject({ skeins: 5, metres: 4 });
    await sync();
    expect(memoryServer.items("stash").get(id)).toMatchObject({ skeins: 5, metres: 4 });
    expect(await undo!()).toBe(true);
    expect(now()).toMatchObject({ skeins: 3, metres: 2.5 });
  });

  it("none left: the entry goes, and Undo brings it back; a colour with no entry starts one", async () => {
    await stashStore.put({ id, what: "thread", ref: "dmc:310", skeins: 1, metres: 0 });
    const undo = await setExactly(now(), "whole", 0, dmc);
    expect(stashStore.get().items!.has(id)).toBe(false);
    await undo!();
    expect(now()).toMatchObject({ skeins: 1 });
    const fresh = await setExactly({ id: "stash:dmc:321", what: "thread", ref: "dmc:321", skeins: 0, metres: 0 }, "whole", 2, dmc);
    expect(stashStore.get().items!.get("stash:dmc:321")).toMatchObject({ skeins: 2, metres: 0 });
    await fresh!();
    expect(stashStore.get().items!.has("stash:dmc:321")).toBe(false);
  });

  it("two devices at once: it is that number, whatever the other one did (redesign 4b, B7)", async () => {
    await stashStore.put({ id, what: "thread", ref: "dmc:310", skeins: 3, metres: 0 });
    await sync();
    // the other device takes one of the three; here, not knowing it yet, it's set to five
    const { rev } = memoryServer.pull(0).records.find((r) => r.id === id)!;
    expect(memoryServer.push("stash", id, { id, what: "thread", ref: "dmc:310", skeins: 2, metres: 0 } as never, rev, ["other:1"], "other")).toMatchObject({ status: 200 });
    await setExactly(now(), "whole", 5, dmc);
    expect(now()).toMatchObject({ skeins: 5 });
    await sync();
    expect([now().skeins, memoryServer.items("stash").get(id)]).toMatchObject([5, { skeins: 5 }]);
  });
});
