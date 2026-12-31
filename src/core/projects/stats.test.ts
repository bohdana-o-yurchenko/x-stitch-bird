import { describe, expect, it } from "vitest";
import { catalogueFabric, lookHex } from "../fabrics/fabrics";
import { progressId, type ProgressEntry } from "./progress";
import { newProject, type Project } from "./projects";
import { monthStats, yearStats } from "./stats";

const at = (d: string) => Date.parse(`${d}T12:00:00`);
const entry = (p: Project, day: string, stitches: number, minutes?: number): ProgressEntry => ({ id: progressId(p.id, day), project: p.id, day, stitches, ...(minutes ? { minutes } : {}) });
const needs = { threads: [{ ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 10 }], beads: [], fabric: { base: "fabric" as const, count: 14, w: 30, h: 30, name: "Zweigart Aida 14 ct · 101" }, stitches: 5000 };

describe("my stats (SPEC §15.75)", () => {
  it("a year: crosses by the day logged; projects started and finished in it; colours, skeins, fabrics of the finished", () => {
    const a = { ...newProject("x", "A", at("2025-11-01")), status: "done" as const, started: at("2025-12-20"), finished: at("2026-01-10"), needs };
    const b = { ...newProject("y", "B", at("2026-01-01")), status: "active" as const, started: at("2026-02-01"), stitches: 100_000 };
    const days = new Map([[a.id, [entry(a, "2025-12-30", 2000), entry(a, "2026-01-02", 3000, 120)]], [b.id, [entry(b, "2026-02-01", 500), entry(b, "2026-02-02", 700)]]]);
    const y = yearStats([a, b], days, 2026, "2026-12-31");
    expect(y.years).toEqual([2026, 2025]);
    expect([y.crosses, y.daysStitched, y.longestStreak, y.minutes]).toEqual([4200, 3, 2, 120]);
    expect([y.started.map((p) => p.name), y.finished.map((p) => p.name)]).toEqual([["B"], ["A"]]);
    expect(y.colours[0]).toMatchObject({ code: "310", metres: 10 });
    expect([y.skeins, y.fabrics]).toEqual([2, [{ name: "Zweigart Aida 14 ct · 101", n: 1 }]]);
    expect(y.months.map((m) => [m.month, m.byProject.get(a.id) ?? 0, m.byProject.get(b.id) ?? 0, m.finished])).toEqual([["2026-01", 3000, 0, 1], ["2026-02", 0, 1200, 0]]);
    expect(yearStats([a, b], days, 2025, "2026-12-31").crosses).toBe(2000);
    expect(yearStats([a, b], days, null, "2026-12-31").crosses).toBe(6200);
  });

  it("a fabric used comes with its colour (redesign L11): the catalogue's, one's own by the page's lookup; none while it isn't known", () => {
    const done = (id: string, fabric: { name: string; ref?: string }) => ({ ...newProject(undefined, id, at("2026-01-01")), id: `project:${id}`, status: "done" as const, finished: at("2026-02-01"), needs: { ...needs, fabric: { ...needs.fabric, ref: undefined, ...fabric } } });
    const white = "fabric:dmc-aida-14/White", list = [done("a", { name: "Old Aida" }), done("b", { name: "White Aida", ref: white }), done("c", { name: "White Aida" }), done("d", { name: "My linen", ref: "ownfabric:1" })];
    const hex = lookHex(catalogueFabric(white)!.look);
    expect(hex).toMatch(/^#/);
    expect(yearStats(list, new Map(), 2026, "2026-12-31").fabrics).toEqual([{ name: "White Aida", n: 2, hex }, { name: "Old Aida", n: 1 }, { name: "My linen", n: 1 }]);
    const own = yearStats(list, new Map(), 2026, "2026-12-31", (ref) => (ref === "ownfabric:1" ? "#EADFC0" : null));
    expect(own.fabrics.find((f) => f.name === "My linen")).toEqual({ name: "My linen", n: 1, hex: "#EADFC0" });
  });

  it("a project added already finished, with nothing logged, counts its crosses on its finish day", () => {
    const old = { ...newProject(undefined, "Old", at("2026-01-01")), status: "done" as const, started: at("2023-02-01"), finished: at("2023-06-01"), stitches: 12_000 };
    const y = yearStats([old], new Map(), 2023, "2026-12-01");
    expect([y.crosses, y.finished.length]).toEqual([12_000, 1]);
    expect(y.fastest?.perDay).toBeCloseTo(12_000 / 120, 0);
    // its finish day isn't a day of stitching
    expect([y.daysStitched, y.perDay]).toEqual([0, null]);
  });

  it("a month, day by day: each day's crosses and projects (most first), the finished, streak and pace so far", () => {
    const a = { ...newProject("x", "A", at("2026-11-01")), status: "done" as const, started: at("2026-11-01"), finished: at("2026-12-03"), stitches: 6000 };
    const b = { ...newProject("y", "B", at("2026-11-01")), status: "active" as const, started: at("2026-11-02") };
    const days = new Map([[a.id, [entry(a, "2026-11-30", 1000), entry(a, "2026-12-01", 300), entry(a, "2026-12-02", 200)]], [b.id, [entry(b, "2026-12-02", 500), entry(b, "2026-12-04", 100)]]]);
    const m = monthStats([a, b], days, "2026-12", "2026-12-05");
    expect([m.crosses, m.daysStitched, m.longestStreak, m.perDay]).toEqual([1100, 3, 2, 220]);
    expect(m.days.get("2026-12-02")?.projects.map((x) => [x.project.name, x.stitches])).toEqual([["B", 500], ["A", 200]]);
    expect(m.days.get("2026-12-03")).toMatchObject({ crosses: 0, finished: [a] });
    expect([m.best?.day, m.projects.map((x) => x.project.name)]).toEqual(["2026-12-02", ["B", "A"]]);
    // a month gone by: the pace over all its days
    expect(monthStats([a, b], days, "2026-11", "2026-12-05").perDay).toBe(Math.round(1000 / 30));
  });
});
