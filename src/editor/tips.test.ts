import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* Tip of the day's memory (SPEC §15.60): this browser always, the account signed in — merged both ways. */
const cloud = vi.hoisted(() => ({ state: null as unknown, reachable: true, puts: [] as { s: unknown; keepalive: boolean }[] }));
vi.mock("@/persistence", async (orig) => ({
  ...(await orig<object>()),
  accountTipApi: {
    get: async () => (cloud.reachable ? cloud.state : undefined),
    put: async (s: unknown, keepalive = false) => {
      if (!cloud.reachable) return null;
      cloud.puts.push({ s: JSON.parse(JSON.stringify(s)), keepalive });
      cloud.state = s;
      return JSON.parse(JSON.stringify(s));
    },
  },
}));
const { TipsService } = await import("./tips");

function storage() {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
}
let store: ReturnType<typeof storage>;
beforeEach(() => {
  vi.useFakeTimers();
  store = storage();
  vi.stubGlobal("localStorage", store);
  cloud.state = null;
  cloud.reachable = true;
  cloud.puts = [];
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const saved = () => JSON.parse(store.data.get("stitchwork.tips") ?? "null");

describe("tip of the day's memory", () => {
  it("someone new waits a day; someone who saw the guide before doesn't", () => {
    expect(new TipsService().state.since).toBeTruthy();
    const fresh = new TipsService().state;
    store.setItem("stitchwork.guideSeen", "1");
    const old = new TipsService().state;
    expect(old).not.toEqual(fresh);
  });

  it("signed out: what's used, seen and switched off is written here a moment later, merged with another tab's", async () => {
    const t = new TipsService();
    t.count("history.undo", "key");
    t.markShown("undo");
    t.shownToday();
    expect(saved()).toBeNull();
    // another tab wrote meanwhile
    const other = new TipsService();
    other.markShown("versions");
    await vi.advanceTimersByTimeAsync(2_000);
    t.setOff(true);
    await vi.advanceTimersByTimeAsync(2_000);
    const s = saved();
    expect(Object.keys(s.shown).sort()).toEqual(["undo", "versions"]);
    expect(s.off).toBe(true);
    expect(cloud.puts).toHaveLength(0);
    // read back by the next visit
    expect(new TipsService().state.off).toBe(true);
  });

  it("signing in: the account's and this browser's become one, in both places", async () => {
    cloud.state = { ...new TipsService().state, shown: { elsewhere: 5 } };
    const t = new TipsService();
    t.markShown("here");
    await t.setSignedIn(true);
    expect(Object.keys(t.state.shown).sort()).toEqual(["elsewhere", "here"]);
    expect(Object.keys((cloud.state as { shown: object }).shown).sort()).toEqual(["elsewhere", "here"]);
    await t.setSignedIn(true);
  });

  it("signed in: changes go to the account a minute later; on / off within seconds; when the page goes, kept alive", async () => {
    const t = new TipsService();
    await t.setSignedIn(true);
    cloud.puts = [];
    t.count("view.zoomIn", "click");
    await vi.advanceTimersByTimeAsync(10_000);
    expect(cloud.puts).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(cloud.puts).toHaveLength(1);
    t.setOff(false);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(cloud.puts).toHaveLength(2);
    t.markShown("x");
    t.flush();
    await vi.advanceTimersByTimeAsync(0);
    expect(cloud.puts.at(-1)!.keepalive).toBe(true);
  });

  it("the account out of reach: nothing lost — sent again next time; signing in unreachable changes nothing", async () => {
    cloud.reachable = false;
    const t = new TipsService();
    await t.setSignedIn(true);
    t.setOff(true);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(cloud.puts).toHaveLength(0);
    cloud.reachable = true;
    t.markShown("y");
    t.setOff(false);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(cloud.puts).toHaveLength(1);
    await t.setSignedIn(false);
  });

  it("storage refusing writes or holding nonsense: a fresh state, kept for the visit", async () => {
    store.setItem("stitchwork.tips", "{broken");
    expect(new TipsService().state.shown).toEqual({});
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => { throw new Error("full"); } });
    const t = new TipsService();
    t.markShown("z");
    await vi.advanceTimersByTimeAsync(2_000);
    expect(t.state.shown.z).toBeTruthy();
  });
});
