import { describe, expect, it, vi } from "vitest";

const server = vi.hoisted(() => ({ list: async (): Promise<unknown[] | null> => [], change: async (): Promise<boolean> => true }));
vi.mock("@/persistence", () => ({
  account: { signedIn: true },
  accountItems: () => ({ list: () => server.list(), change: () => server.change() }),
}));

const { wantsStore } = await import("./wants");
const w = (ref: string) => ({ id: `want:${ref}`, what: "thread" as const, ref, unit: "skeins" as const, n: 1, at: 1 });

describe("the shopping list's store (BACKLOG B61)", () => {
  it("nothing to change before it's read; read once per account; signed out, forgotten", async () => {
    expect(await wantsStore.change([w("a")], [])).toBe(false);
    server.list = async () => [w("a")];
    const seen = vi.fn();
    const off = wantsStore.subscribe(seen);
    wantsStore.load("u1");
    wantsStore.load("u1");
    await vi.waitFor(() => expect(wantsStore.get().items?.size).toBe(1));
    expect(seen).toHaveBeenCalled();
    off();
    wantsStore.load(null);
    expect(wantsStore.get().items).toBeNull();
  });

  it("not reachable: failed; a change not saved goes back, a later change of the same entry stays", async () => {
    server.list = async () => null;
    wantsStore.load("u2");
    await vi.waitFor(() => expect(wantsStore.get().failed).toBe(true));
    server.list = async () => [w("a")];
    wantsStore.load("u3");
    await vi.waitFor(() => expect(wantsStore.get().items?.size).toBe(1));
    server.change = async () => false;
    expect(await wantsStore.change([w("b")], ["want:a"])).toBe(false);
    expect([...wantsStore.get().items!.keys()]).toEqual(["want:a"]);
    expect(wantsStore.get().failed).toBe(true);
    server.change = async () => true;
  });
});
