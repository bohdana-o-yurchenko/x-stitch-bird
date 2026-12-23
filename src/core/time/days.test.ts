import { describe, expect, it } from "vitest";
import { dayBounds, dayOfIso, daysBetween, DAY_MS, endOfDay, utcDay } from "./days";

const NOW = Date.parse("2026-03-02T23:30:00Z");

describe("days", () => {
  it("names a UTC day, and one before it, across a month", () => {
    expect(utcDay(NOW)).toBe("2026-03-02");
    expect(utcDay(NOW, 2)).toBe("2026-02-28");
  });

  it("bounds a range: today counted in, the open ends null", () => {
    expect(dayBounds("all", "2026-01-01", "2026-01-31", NOW)).toEqual([null, null]);
    expect(dayBounds("7", "", "", NOW)).toEqual(["2026-02-24", null]);
    expect(dayBounds("custom", "2026-01-01", "", NOW)).toEqual(["2026-01-01", null]);
    expect(dayBounds("custom", "", "2026-01-31", NOW)).toEqual([null, "2026-01-31"]);
  });

  it("counts the days from start to finish: at least one, none while unknown", () => {
    expect(daysBetween(NOW, NOW + 60_000)).toBe(1);
    expect(daysBetween(NOW, NOW + 10 * DAY_MS)).toBe(10);
    expect(daysBetween(undefined, NOW)).toBe(0);
    expect(daysBetween(NOW, undefined)).toBe(0);
  });

  it("takes the day of an ISO time, and a day's last moment", () => {
    expect(dayOfIso("2026-03-02T23:59:59.000Z")).toBe("2026-03-02");
    expect(dayOfIso(null)).toBe("");
    expect(endOfDay("2026-03-02")).toBe("2026-03-02T23:59:59.000Z");
    expect(endOfDay("")).toBeUndefined();
  });
});
