import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { account } from "./accountPatterns";
import { accountTipApi } from "./accountTips";

/* The tip of the day's state in the account (SPEC §15.60): what comes back, and what's taken as nothing. */
const state = { v: 1, since: "2026-11-20", day: null, off: false, offAt: 0, shown: {}, used: {} };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn(async () => json(state));
  vi.stubGlobal("fetch", fetchMock);
  account.signedIn = true;
});
afterEach(() => {
  vi.unstubAllGlobals();
  account.signedIn = false;
});

describe("the tip of the day's state in the account", () => {
  it("signed out: nothing asked", async () => {
    account.signedIn = false;
    expect(await accountTipApi.get()).toBeUndefined();
    expect(await accountTipApi.put(state as never)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("get: the account's state; null when it has none; undefined when unreachable or malformed", async () => {
    expect(await accountTipApi.get()).toEqual(state);
    fetchMock.mockImplementation(async () => json(null));
    expect(await accountTipApi.get()).toBeNull();
    fetchMock.mockImplementation(async () => json({ v: 99 }));
    expect(await accountTipApi.get()).toBeUndefined();
    fetchMock.mockImplementation(async () => json({}, 500));
    expect(await accountTipApi.get()).toBeUndefined();
    fetchMock.mockImplementation(async () => {
      throw new Error("offline");
    });
    expect(await accountTipApi.get()).toBeUndefined();
  });

  it("put: sends this browser's state (kept alive when the page goes), the merged one back; null when it failed", async () => {
    expect(await accountTipApi.put(state as never, true)).toEqual(state);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect([url, init.method, init.keepalive, JSON.parse(init.body)]).toEqual(["/api/tips", "PUT", true, state]);
    fetchMock.mockImplementation(async () => json({ nope: 1 }));
    expect(await accountTipApi.put(state as never)).toBeNull();
    fetchMock.mockImplementation(async () => json({}, 409));
    expect(await accountTipApi.put(state as never)).toBeNull();
    fetchMock.mockImplementation(async () => {
      throw new Error("offline");
    });
    expect(await accountTipApi.put(state as never)).toBeNull();
  });
});
