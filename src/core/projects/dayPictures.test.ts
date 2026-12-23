import { describe, expect, it } from "vitest";
import { dayProjects, daySlots } from "./dayPictures";
import { newProject } from "./projects";
import type { MonthDay } from "./stats";

const p = (id: string) => ({ ...newProject(undefined, id, 0), id });
const day = (stitched: string[], finished: string[] = []): MonthDay => ({ day: "2026-03-01", crosses: stitched.length, whole: false, projects: stitched.map((id) => ({ project: p(id), stitches: 1 })), finished: finished.map(p) });

describe("a day's pictures", () => {
  it("shows the projects stitched, then those only finished, three at most", () => {
    expect(dayProjects(undefined)).toEqual({ shown: [], more: 0 });
    const d = dayProjects(day(["a", "b"], ["b", "c", "d"]));
    expect(d.shown.map((x) => x.id)).toEqual(["a", "b", "c"]);
    expect(d.more).toBe(1);
  });

  it("places one over the square, two side by side, three with the first on the left", () => {
    expect(daySlots(1, 0.1)).toEqual([[0, 0, 1, 1]]);
    expect(daySlots(2, 0.2)).toEqual([[0, 0, 0.4, 1], [0.6000000000000001, 0, 0.4, 1]]);
    expect(daySlots(3, 0).map(([x, y]) => [x, y])).toEqual([[0, 0], [0.5, 0], [0.5, 0.5]]);
  });
});
