import { describe, expect, it, vi } from "vitest";

vi.mock("@/persistence", () => ({ account: { signedIn: true }, accountItems: () => ({}) }));

const { memoryServer } = await import("../../tests/support/memoryAccount");
const { accountSync } = await import("./sync/account");
const { wantsStore } = await import("./wants");
const w = (ref: string) => ({ id: `want:${ref}`, what: "thread" as const, ref, unit: "skeins" as const, n: 1, at: 1 });

describe("the shopping list's store (BACKLOG B61, on the records engine)", () => {
  it("the account's list; a change shown at once, then on the account; signed out, gone from the page", async () => {
    memoryServer.push("want", "want:a", w("a"), 0, ["seed"], "seed");
    const seen = vi.fn();
    const off = wantsStore.subscribe(seen);
    wantsStore.load("u1");
    await vi.waitFor(() => expect(wantsStore.get().items?.size).toBe(1));
    expect(seen).toHaveBeenCalled();
    expect(await wantsStore.change([w("b")], ["want:a"])).toBe(true);
    expect([...wantsStore.get().items!.keys()]).toEqual(["want:b"]);
    for (let i = 0; i < 3; i++) await accountSync.get().engine!.sync();
    expect([...memoryServer.items("want").keys()]).toEqual(["want:b"]);
    off();
    await accountSync.use(null);
    expect(wantsStore.get().items).toBeNull();
  });
});
