import { describe, expect, it } from "vitest";
import { progressId } from "./progress";
import { periodStats } from "./period";
import { projectColours } from "./projectColours";
import { newProject, type Project } from "./projects";
import { crossDays } from "./stats";

const at = (d: string) => Date.parse(`${d}T12:00:00`);
/** Projects by letter, each with the days it was stitched. */
function made(days: Record<string, string[]>) {
  const projects = Object.keys(days).map((name, i) => ({ ...newProject(undefined, name, at("2020-01-01") + i), id: `project:p${name}`, status: "active" as const }));
  const byProject = new Map(projects.map((p) => [p.id, days[p.name]!.map((day) => ({ id: progressId(p.id, day), project: p.id, day, stitches: 10 }))]));
  return { projects: projects as Project[], byProject };
}
const colours = (days: Record<string, string[]>) => {
  const { projects, byProject } = made(days), of = projectColours(crossDays(projects, byProject));
  return Object.fromEntries(projects.filter((p) => of.has(p.id)).map((p) => [p.name, of.get(p.id)]));
};
const LETTERS = [..."ABCDEFGHI"];

describe("a project's colour in the graphs of My stats (SPEC §15.75)", () => {
  it("by the first day stitched; the ninth in one year is grey; one never stitched has none", () => {
    const year = Object.fromEntries(LETTERS.map((l, i) => [l, [`2026-0${i + 1}-05`]]));
    expect(colours({ ...year, Z: [] })).toEqual({ A: 0, B: 1, C: 2, D: 3, E: 4, F: 5, G: 6, H: 7, I: null });
    expect(colours({ A: ["2026-03-01"], B: ["2026-02-01"] })).toEqual({ A: 1, B: 0 });
  });

  it("two share a colour only when no year has both: the next year begins with the first again", () => {
    expect(colours({ A: ["2025-03-01"], B: ["2025-05-01", "2026-01-10"], C: ["2026-02-01"], D: ["2026-03-01"] })).toEqual({ A: 0, B: 1, C: 0, D: 2 });
    const nine = Object.fromEntries(LETTERS.map((l, i) => [l, [`${2018 + i}-05-05`]]));
    expect(new Set(Object.values(colours(nine)))).toEqual(new Set([0]));
  });

  it("the same in a month, its year and all time", () => {
    const { projects, byProject } = made({ A: ["2025-03-01"], B: ["2025-05-01", "2026-01-10"], C: ["2026-02-01"], D: ["2026-02-03"] });
    const [month, year, all] = (["2026-02", "2026", "all"] as const).map((p) => periodStats(projects, byProject, p, "2026-12-30").colourOf);
    expect(month).toEqual(all);
    expect(year).toEqual(all);
  });

  it("one more day doesn't change the colour of others stitched before it: one that comes back takes another itself", () => {
    const before = { A: ["2025-03-01"], B: ["2025-04-01"], C: ["2026-01-02"], D: ["2026-01-03"] };
    expect(colours(before)).toEqual({ A: 0, B: 1, C: 0, D: 1 });
    expect(colours({ ...before, A: ["2025-03-01", "2026-01-05"] })).toEqual({ A: 2, B: 1, C: 0, D: 1 });
    expect(colours({ ...before, C: ["2026-01-02", "2026-06-02"] })).toEqual({ A: 0, B: 1, C: 0, D: 1 });
  });

  it("grey only for a ninth in one year: with none left for the one that comes back, the one with its colour moves", () => {
    // 2025: A and five more; 2026: three new ones, then A again — together they have all eight
    const days: Record<string, string[]> = {};
    LETTERS.slice(0, 8).forEach((l, i) => (days[l] = [`2025-0${i + 1}-01`]));
    days.X = ["2026-01-01"];
    days.A!.push("2026-02-01");
    const got = colours(days);
    expect(got).toMatchObject({ A: 0, X: 1, B: 1, H: 7 });
    expect(Object.values(got)).not.toContain(null);
  });

  it("no two of one year ever share one, whatever the days", () => {
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let round = 0; round < 60; round++) {
      const days = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [`p${i}`, Array.from({ length: 1 + rnd(4) }, () => `${2022 + rnd(5)}-0${1 + rnd(9)}-1${rnd(10)}`)]));
      const of = colours(days);
      for (const y of [2022, 2023, 2024, 2025, 2026]) {
        const there = Object.keys(days).filter((p) => days[p]!.some((d) => d.startsWith(`${y}`))).map((p) => of[p]).filter((c) => c !== null);
        expect(new Set(there).size).toBe(there.length);
      }
    }
  });
});
