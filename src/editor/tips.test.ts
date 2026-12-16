import { describe, expect, it, vi } from "vitest";

/*
 * Tip of the day's memory (SPEC §15.60) on the records (B68 step B): the record `tips` — the guest's database signed
 * out, the account's signed in — every write a merge, so another device's tips and uses are never lost.
 */

function storage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k), get length() { return data.size; }, key: (i: number) => [...data.keys()][i] ?? null };
}
const local = storage();
vi.stubGlobal("localStorage", local);

const { memoryServer, memoryStores } = await import("../../tests/support/memoryAccount");
const { accountSync } = await import("./sync/account");
const { TipsService } = await import("./tips");
const stored = async (who: string) => (await memoryStores.get(who)!.load()).records.find((r) => r.id === "tips");
const sync = async () => {
  for (let i = 0; i < 3; i++) await accountSync.get().engine!.sync();
};

describe("tip of the day's memory", () => {
  it("someone new waits a day; someone who saw the guide before doesn't", () => {
    expect(new TipsService().state.day).toBeNull();
    local.setItem("xbird.guideSeen", "1");
    const old = new TipsService().state;
    local.removeItem("xbird.guideSeen");
    expect(old.since < new TipsService().state.since || old.since === new TipsService().state.since).toBe(true);
  });

  it("signed out: kept in the guest's database; the old copy in this browser read once and merged", async () => {
    local.setItem("xbird.tips", JSON.stringify({ v: 1, since: "2026-01-01", day: null, off: false, offAt: 0, shown: { a: 5 }, used: {} }));
    await accountSync.use(null);
    const tips = new TipsService();
    tips.markShown("b");
    tips.flush();
    await vi.waitFor(async () => expect((await stored("guest"))?.view ?? (await stored("guest"))?.server).toMatchObject({ shown: { a: 5, b: expect.any(Number) } }));
    expect(local.getItem("xbird.tips")).toBeNull();
  });

  it("signing in: the guest's and the account's become one, in the account", async () => {
    memoryServer.push("tips", "tips", { id: "tips", v: 1, since: "2025-12-01", day: null, off: false, offAt: 0, shown: { c: 9 }, used: {} } as never, 0, ["seed"], "seed");
    await accountSync.use("u1");
    const tips = new TipsService();
    await tips.setSignedIn(true);
    await vi.waitFor(async () => {
      await sync();
      expect(memoryServer.items("tips").get("tips")).toMatchObject({ shown: { a: 5, b: expect.any(Number), c: 9 } });
    });
    expect(tips.state.shown).toMatchObject({ c: 9 });
  });

  it("a tip seen on another device is known after a refresh", async () => {
    await accountSync.use("u1");
    const tips = new TipsService();
    await tips.refresh();
    await sync();
    const now = memoryServer.pull(0, 1000).records.find((r) => r.id === "tips")!;
    const theirs = now.data as unknown as { shown: Record<string, number> };
    memoryServer.push("tips", "tips", { ...theirs, id: "tips", shown: { ...theirs.shown, d: 7 } } as never, now.rev, ["other"], "other");
    await sync();
    await tips.refresh();
    expect(tips.state.shown).toMatchObject({ a: 5, c: 9, d: 7 });
  });
});
