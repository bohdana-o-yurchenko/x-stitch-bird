import { describe, expect, it } from "vitest";
import { barLayout, lines } from "./periodLayout";

const layout = (width: number, n: number, value: number, days = false) => {
  const all = Array<number>(n).fill(value);
  return barLayout(width, all.map(String), all, all.map((v) => String(v)), days);
};
const labelled = (g: ReturnType<typeof layout>, n: number) => Array.from({ length: n }, (_, i) => i).filter(g.labelled);

describe("the graph of a period: its sizes", () => {
  it("the lines stand at round numbers, three over 0 at most", () => {
    expect([260, 4254, 1860, 1, 7, 0].map((v) => lines(v))).toEqual([[0, 100, 200], [0, 2000, 4000], [0, 1000], [0, 1], [0, 5], [0]]);
    for (let v = 1; v < 3e6; v = Math.ceil(v * 1.37)) expect(lines(v).length, `${v}`).toBeLessThanOrEqual(4);
  });

  it("the highest bar leaves room for its number", () => {
    const g = layout(1076, 30, 260, true);
    expect([g.height, g.y(260), g.y(0)]).toEqual([228, 202, 0]);
  });

  it("bars as on the board: 44 in a year, 28 in two, 24 in a month", () => {
    expect([layout(1076, 12, 4254).bar, layout(1076, 24, 4254).bar, layout(1076, 30, 260, true).bar]).toEqual([44, 28, 24.1]);
    expect(layout(1076, 720, 4254).bar).toBeGreaterThanOrEqual(1);
  });

  it("numbers over the bars only where they have room", () => {
    expect([layout(1076, 12, 4254).tight, layout(1076, 31, 360, true).tight, layout(1076, 31, 3360, true).tight, layout(900, 12, 100).tight, layout(1076, 60, 1500).tight]).toEqual([false, false, true, true, true]);
    // a wide one beside an empty day, or a short one, still fits
    const beside = [1360, 0, 1160, 420, 0];
    const of = [...beside, ...beside, ...beside, ...beside, ...beside, ...beside];
    expect(barLayout(1076, of.map(String), of, of.map((v) => v.toLocaleString("uk")), true).tight).toBe(false);
  });

  it("labels: every day, or 1, 7, 14, 21, 28; every month, then fewer, always with January", () => {
    expect(labelled(layout(1076, 30, 9, true), 30)).toHaveLength(30);
    expect(labelled(layout(640, 30, 9, true), 30)).toHaveLength(30);
    expect(labelled(layout(520, 30, 9, true), 30)).toEqual([0, 6, 13, 20, 27]);
    expect(labelled(layout(1076, 24, 9), 24)).toHaveLength(24);
    expect(labelled(layout(1076, 36, 9), 36).slice(0, 4)).toEqual([0, 2, 4, 6]);
    expect(labelled(layout(1076, 720, 9), 720).slice(0, 3)).toEqual([0, 36, 72]);
  });

  it("weekends: two days together, one alone at the month's edge", () => {
    const off = [true, false, false, false, false, false, true, true, false, true];
    expect(layout(1076, 10, 9).weekends(off).map((b) => [b.left, b.width])).toEqual([[0, 10], [60, 20], [90, 10]]);
  });
});
