import { describe, expect, it } from "vitest";
import { periodStats, type PeriodStats } from "./period";
import { progressId, type ProgressEntry } from "./progress";
import { newProject, type Project } from "./projects";
import { monthStats, yearStats } from "./stats";

const at = (d: string) => Date.parse(`${d}T12:00:00`);
const entry = (p: Project, day: string, stitches: number, minutes?: number): ProgressEntry => ({ id: progressId(p.id, day), project: p.id, day, stitches, ...(minutes ? { minutes } : {}) });
const needs = { threads: [{ ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 10 }], beads: [], fabric: { base: "fabric" as const, count: 14, w: 30, h: 30, name: "Aida" }, stitches: 5000 };
const make = (name: string, o: Partial<Project>): Project => ({ ...newProject(undefined, name, at("2025-01-01")), id: `project:p${name}`, ...o });

const A = make("A", { created: 1, status: "done", started: at("2025-12-20"), finished: at("2026-11-28"), needs });
const B = make("B", { created: 2, status: "active", stitches: 1000 });
const IDLE = make("I", { created: 3, status: "active", stitches: 500 });
const PAUSED = make("P", { created: 4, status: "paused", stitches: 500 });
const OLD = make("O", { created: 5, status: "done", started: at("2024-02-01"), finished: at("2024-06-01"), stitches: 12_000 });
const ALL = [A, B, IDLE, PAUSED, OLD];
const DAYS = new Map([
  [A.id, [entry(A, "2025-12-30", 2000), entry(A, "2026-11-01", 300, 60), entry(A, "2026-11-02", 100)]],
  [B.id, [entry(B, "2026-11-02", 400), entry(B, "2026-11-04", 200, 120), entry(B, "2026-12-05", 100)]],
  [PAUSED.id, [entry(PAUSED, "2026-11-04", 50)]],
]);
const NOW = "2026-12-10";
const of = (period: string, projects = ALL, today = NOW) => periodStats(projects, DAYS, period, today);
const who = (s: PeriodStats) => s.projects.map((x) => [x.project.name, x.crosses, x.days, x.share]);

describe("My stats: a month, a year and all time in one shape (SPEC §15.75)", () => {
  it("the bars: every day of the month, every month of the year, every month from the first year's January, the empty and the coming too", () => {
    const month = of("2026-11").bars;
    expect([month.length, month[0]!.key, month.at(-1)!.key]).toEqual([30, "2026-11-01", "2026-11-30"]);
    expect(of("2026-02").bars).toHaveLength(28);
    expect(of("2026-12").bars).toHaveLength(31);
    expect(month.map((b) => b.crosses).slice(0, 5)).toEqual([300, 500, 0, 250, 0]);
    expect([...month[1]!.byProject]).toEqual([[A.id, 100], [B.id, 400]]);
    expect(month[27]!.finished).toEqual([A]);
    const year = of("2026").bars;
    expect(year.map((b) => b.key)).toEqual(Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, "0")}`));
    expect([year[10]!.crosses, year[11]!.crosses, year[10]!.finished]).toEqual([1050, 100, [A]]);
    const all = of("all").bars;
    expect([all.length, all[0]!.key, all.at(-1)!.key, all[5]!.crosses]).toEqual([36, "2024-01", "2026-12", 12_000]);
  });

  it("the seven numbers, by the rules of the pictures to share", () => {
    const m = of("2026-11"), was = monthStats(ALL, DAYS, "2026-11", NOW);
    expect([m.crosses, m.finished.length, m.daysStitched, m.longestStreak, m.perDay, m.best, m.perHour]).toEqual([1050, 1, 3, 2, 35, { day: "2026-11-02", crosses: 500 }, 167]);
    expect([was.crosses, was.finished.length, was.daysStitched, was.longestStreak, was.perDay, was.best?.day]).toEqual([1050, 1, 3, 2, 35, "2026-11-02"]);
    for (const [period, year] of [["2026", 2026], ["2025", 2025], ["2024", 2024], ["all", null]] as const) {
      const y = yearStats(ALL, DAYS, year, NOW), p = of(period);
      expect([p.crosses, p.finished.length, p.daysStitched, p.longestStreak, p.perDay, p.perHour], period).toEqual([y.crosses, y.finished.length, y.daysStitched, y.longestStreak, y.perDay, y.perHour]);
      expect([p.colours, p.skeins, p.fabrics], period).toEqual([y.colours, y.skeins, y.fabrics]);
    }
    expect(of("all").best).toEqual({ day: "2025-12-30", crosses: 2000 });
  });

  it("the average, the best day and an hour are none when there is nothing to count from", () => {
    const none = ({ perDay, best, perHour }: PeriodStats) => [perDay, best, perHour];
    expect(none(of("2026-03"))).toEqual([null, null, null]);
    // only a project from before the app: its finish day isn't a day of stitching
    expect(none(of("2024"))).toEqual([null, null, null]);
    expect(none(of("2025"))).toEqual([2000 / 2, { day: "2025-12-30", crosses: 2000 }, null]);
  });

  it("the projects: crosses and days of each, most first; being stitched without crosses, last, only where today is", () => {
    // a past month: only what was stitched then, no percent
    expect(who(of("2026-11"))).toEqual([["B", 600, 2, null], ["A", 400, 2, null], ["P", 50, 1, null]]);
    expect(who(of("2025"))).toEqual([["A", 2000, 1, null]]);
    // this month, this year, all time
    expect(who(of("2026-12"))).toEqual([["B", 100, 1, 0.7], ["I", 0, 0, 0]]);
    expect(who(of("2026"))).toEqual([["B", 700, 3, 0.7], ["A", 400, 2, null], ["P", 50, 1, null], ["I", 0, 0, 0]]);
    expect(who(of("all")).slice(0, 2)).toEqual([["O", 12_000, 0, null], ["A", 2400, 3, null]]);
    expect([of("2026-11").current, of("2026-12").current, of("2025").current, of("all").current]).toEqual([false, true, false, true]);
  });

  it("the fastest from two finished on; colours and fabrics of the month's finished", () => {
    expect(of("2026").fastest).toBeNull();
    expect(of("all").fastest?.project.name).toBe("O");
    const m = of("2026-11");
    expect([m.colours.map((c) => c.code), m.skeins, m.fabrics]).toEqual([["310"], 2, [{ name: "Aida", n: 1 }]]);
    expect(of("2026-12").colours).toEqual([]);
  });

  it("an account with nothing in it, and a mistyped year, make no trouble", () => {
    const empty = periodStats([], new Map(), "all", NOW);
    expect([empty.bars.length, empty.crosses, empty.projects]).toEqual([12, 0, []]);
    const odd = periodStats([B], new Map([[B.id, [entry(B, "0202-11-02", 5)]]]), "all", NOW);
    expect([odd.crosses, odd.bars.length]).toEqual([5, 720]);
  });
});
