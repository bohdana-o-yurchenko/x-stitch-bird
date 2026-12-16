import { describe, expect, it } from "vitest";
import { netMoment, type Net } from "./syncMoments";

const fresh = (): Net => ({ online: false, offline: false, waiting: 0, noticed: false });

describe("netMoment (B: 'You're offline' after every navigation)", () => {
  it("says going offline once, however often the status repeats it", () => {
    const n = fresh();
    expect(netMoment(n, { state: "synced", pending: 0 })).toBeNull();
    expect(netMoment(n, { state: "offline", pending: 0 })).toBe("wentOffline");
    // the bar drawn again on the next page reads the same state: nothing more
    expect(netMoment(n, { state: "offline", pending: 1 })).toBeNull();
    expect(netMoment(n, { state: "offline", pending: 2 })).toBeNull();
  });

  it("a tab that starts offline isn't told (the bar says it)", () => {
    const n = fresh();
    expect(netMoment(n, { state: "loading", pending: 0 })).toBeNull();
    expect(netMoment(n, { state: "offline", pending: 0 })).toBeNull();
  });

  it("back online: the changes that waited, once", () => {
    const n = fresh();
    netMoment(n, { state: "synced", pending: 0 });
    netMoment(n, { state: "offline", pending: 0 });
    netMoment(n, { state: "offline", pending: 3 });
    expect(netMoment(n, { state: "syncing", pending: 3 })).toBeNull();
    expect(netMoment(n, { state: "synced", pending: 0 })).toEqual({ backOnline: 3 });
    expect(netMoment(n, { state: "synced", pending: 0 })).toBeNull();
  });

  it("back online after a problem toast: no 'back online' word", () => {
    const n = fresh();
    netMoment(n, { state: "synced", pending: 0 });
    netMoment(n, { state: "offline", pending: 1 });
    n.noticed = true;
    expect(netMoment(n, { state: "synced", pending: 0 })).toBeNull();
  });
});
