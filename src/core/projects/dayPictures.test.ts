import { describe, expect, it } from "vitest";
import { dayTiles } from "./dayPictures";
import { newProject } from "./projects";
import type { MonthDay } from "./stats";

const p = (id: string) => ({ ...newProject(undefined, id, 0), id });
const day = (stitched: string[], finished: string[] = []): MonthDay => ({ day: "2026-03-01", crosses: stitched.length, whole: false, projects: stitched.map((id) => ({ project: p(id), stitches: 1 })), finished: finished.map(p) });

describe("a day's pictures", () => {
  it("shows the projects stitched, then those only finished", () => {
    expect(dayTiles(undefined)).toEqual({ shown: [], more: 0 });
    expect(dayTiles(day(["a", "b"], ["b", "c"])).shown.map((x) => x.id)).toEqual(["a", "b", "c"]);
  });

  it("the calendar has four places: four pictures, or three and how many more", () => {
    const four = dayTiles(day(["a", "b", "c", "d"])), six = dayTiles(day(["a", "b", "c", "d", "e"], ["f"]));
    expect([four.shown.length, four.more]).toEqual([4, 0]);
    expect([six.shown.map((x) => x.id), six.more]).toEqual([["a", "b", "c"], 3]);
  });
});
