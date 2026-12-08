import { describe, expect, it } from "vitest";
import { addDays, cleanProgress, daysLeft, daysRun, DEFAULT_PACE, MAX_RUN, forecast, history, pace, pausedSpans, progressId, streaks, usualPace, type ProgressEntry } from "./progress";

const P = "project:abcd1234";
const e = (day: string, o: Partial<ProgressEntry>): ProgressEntry => ({ id: progressId(P, day), project: P, day, ...o });

describe("a project's progress (SPEC §15.74)", () => {
  it("each entry is that day's increase; totals are sums; shares and crosses fill each other in with a total", () => {
    const h = history([e("2026-11-02", { stitches: 300 }), e("2026-11-01", { stitches: 100 }), e("2026-11-03", { done: 0.001 })], 410_000);
    expect(h.map((d) => [d.entry.day, d.stitches, d.total])).toEqual([["2026-11-01", 100, 100], ["2026-11-02", 300, 400], ["2026-11-03", 410, 810]]);
    expect(h[2]!.done).toBeCloseTo(810 / 410_000);
    // without a total: crosses still add up; the share only from shares
    expect(history([e("2026-11-01", { stitches: 50 })], null)[0]!.done).toBeNull();
  });

  it("only clean entries are kept: one a day, its id from project and day", () => {
    expect(cleanProgress(e("2026-11-01", { stitches: 12.6, note: "  крило " }))).toEqual(e("2026-11-01", { stitches: 13, note: "крило" }));
    for (const bad of [e("2026-13-40", { stitches: 1 }), { ...e("2026-11-01", { stitches: 1 }), id: "progress:x:2026-11-01" }, e("2026-11-01", {}), e("2026-11-01", { done: 2 })])
      expect(cleanProgress(bad)).toBeNull();
  });

  it("pace over calendar days, paused spans left out; a forecast with its range; nothing with too little to go on", () => {
    const days = history(["2026-11-01", "2026-11-05", "2026-11-10"].map((d) => e(d, { stitches: 1000 })), 100_000);
    const until = "2026-11-10";
    expect(pace(days.slice(0, 2), [], until)).toEqual({ recent: null, overall: null });
    const p = pace(days, [], until);
    expect(p.overall).toBeCloseTo(3000 / 10);
    const paused = pace(days, pausedSpans([{ day: "2026-11-02", status: "paused" }, { day: "2026-11-04", status: "active" }], until), until);
    expect(paused.overall).toBeCloseTo(3000 / 8);
    const f = forecast(97_000, p, until)!;
    expect(f.day).toBe(addDays(until, Math.ceil(97_000 / (3000 / 10))));
    expect(forecast(0, p, until)).toBeNull();
  });

  it("one's usual pace over all projects, the last 12 weeks; days left at it, or at 400 a day (B53)", () => {
    const Q = "project:efgh5678";
    const other = (day: string, stitches: number): ProgressEntry => ({ id: progressId(Q, day), project: Q, day, stitches });
    const until = "2026-11-10";
    // two projects, the same day added up; a share-only day and one older than 12 weeks left out
    const all = [[e("2026-11-01", { stitches: 500 }), e("2026-11-05", { done: 0.1 }), e("2026-01-01", { stitches: 9999 })], [other("2026-11-01", 500), other("2026-11-04", 300), other("2026-11-10", 200)]];
    expect(usualPace(all, until)).toBeCloseTo(1500 / 10);
    // too little: fewer than 3 days, or under a week
    expect(usualPace([[e("2026-11-01", { stitches: 500 }), e("2026-11-02", { stitches: 500 })]], until)).toBeNull();
    expect(usualPace([[e("2026-11-08", { stitches: 5 }), e("2026-11-09", { stitches: 5 }), e("2026-11-10", { stitches: 5 })]], until)).toBeNull();
    expect(daysLeft(1000, 150)).toBe(7);
    expect(daysLeft(1000, null)).toBe(Math.ceil(1000 / DEFAULT_PACE));
    expect(daysLeft(0, 150)).toBe(0);
  });

  it("streaks: the longest run of days, and the one going on (today not stitched yet doesn't end it)", () => {
    expect(streaks(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-05", "2026-11-06"], "2026-11-07")).toEqual({ longest: 3, current: 2 });
    expect(streaks(["2026-11-01"], "2026-11-05")).toEqual({ longest: 1, current: 0 });
  });
});

describe("days stitched, said at once (SPEC §15.91)", () => {
  it("the same crosses each day, the days already logged left out", () => {
    expect(daysRun("2026-12-01", "2026-12-04", 300, "each", new Set(["2026-12-02"]))).toEqual([
      { day: "2026-12-01", stitches: 300 }, { day: "2026-12-03", stitches: 300 }, { day: "2026-12-04", stitches: 300 },
    ]);
  });
  it("crosses in all spread over the days, the odd ones first", () => {
    expect(daysRun("2026-12-01", "2026-12-03", 1000, "total").map((d) => d.stitches)).toEqual([334, 333, 333]);
    expect(daysRun("2026-12-01", "2026-12-05", 3, "total").map((d) => d.day)).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"]);
  });
  it("nothing for dates the wrong way round, nothing to log, or too many days", () => {
    expect(daysRun("2026-12-04", "2026-12-01", 100, "each")).toEqual([]);
    expect(daysRun("2026-12-01", "2026-12-01", 0, "each")).toEqual([]);
    expect(daysRun("2026-12-01", "2026-12-01", 50, "each", new Set(["2026-12-01"]))).toEqual([]);
    expect(daysRun("2026-01-01", addDays("2026-01-01", MAX_RUN), 10, "each")).toEqual([]);
  });
});
