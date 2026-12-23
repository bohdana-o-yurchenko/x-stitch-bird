import { describe, expect, it } from "vitest";
import { chart, firstPageOf, moveChart } from "./printOptions";

const a = chart("bw", "hidden"), b = chart("real", "hidden"), c = chart("muted", "contrast");

describe("moving a chart in the list", () => {
  it("up and down by one, leaving the list given as it was", () => {
    const list = [a, b, c];
    expect(moveChart(list, 2, -1)).toEqual([a, c, b]);
    expect(moveChart(list, 0, 1)).toEqual([b, a, c]);
    expect(list).toEqual([a, b, c]);
  });
});

describe("the first page of a chart", () => {
  const plan = (charts: [number, number][], total: number) => ({ total, charts: charts.map(([chartPages, keyPages]) => ({ chartPages, keyPages })) }) as Parameters<typeof firstPageOf>[0];

  it("comes after the pages around the charts and the charts before it, with their keys", () => {
    // 3 pages of cover and the rest, then a chart of 4 + its key, then one of 2 with none
    const p = plan([[4, 1], [2, 0]], 10);
    expect(firstPageOf(p, 0)).toBe(4);
    expect(firstPageOf(p, 1)).toBe(9);
  });

  it("is page 1 when the file is only charts", () => {
    expect(firstPageOf(plan([[1, 0]], 1), 0)).toBe(1);
  });
});
