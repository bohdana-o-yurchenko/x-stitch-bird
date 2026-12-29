import { describe, expect, it } from "vitest";
import { firstScreen } from "./firstScreen";
import { COUNT, DAYS, IN_SKY, IN_WORDS, HERO, OF_FLOSS, sewnAt, WORDS } from "./scene/flock";
import { momentAt } from "./scene/layout";

describe("the landing's crosses", () => {
  it("the numbers it shows are the design's own: four threads and the days of the month add up to it", () => {
    expect([COUNT, OF_FLOSS]).toEqual([2975, [1601, 238, 420, 716]]);
    expect(DAYS.map((d) => [d.day, d.crosses.length])).toEqual([[2, 179], [3, 179], [5, 179], [6, 179], [9, 121], [10, 130], [12, 245], [13, 192], [16, 259], [18, 266], [20, 168], [23, 135], [24, 220], [26, 103], [27, 420]]);
    expect(DAYS.reduce((n, d) => n + d.crosses.length, 0)).toBe(COUNT);
    expect([sewnAt(0) < sewnAt(0.55), sewnAt(0.55)]).toEqual([true, 1789]);
  });
  it("every place of the first screen and of the files' names has one cross of its own", () => {
    const own = (s: typeof IN_SKY) => s.first.reduce((n, v) => n + v, 0);
    expect([own(IN_SKY), own(IN_WORDS)]).toEqual([HERO.length, WORDS.length]);
  });
});

describe("the landing's first screen", () => {
  it("is one column under 1000 and on an upright tablet, else always as tall as the window", () => {
    expect([[390, 844], [999, 700], [1100, 1300], [1100, 800], [1440, 900]].map(([w, h]) => firstScreen(w!, h!, false, false).one)).toEqual([true, true, true, false, false]);
    for (const [w, h] of [[1280, 590], [1440, 900], [1920, 1080]] as const) {
      const s = firstScreen(w, h, false, false);
      expect(Math.abs(s.hh * s.zoom - h)).toBeLessThan(2);
      expect(s.pw * s.zoom).toBeLessThanOrEqual(w + 1);
    }
  });
  it("holds nothing in place with less motion asked for, or on a phone on its side", () => {
    expect([firstScreen(1440, 900, false, true), firstScreen(844, 390, true, false), firstScreen(390, 844, true, false)].map((s) => [s.still, s.quiet])).toEqual([[true, true], [true, false], [false, false]]);
  });
  it("shows the pictures one after another, from the first to the last", () => {
    const s = firstScreen(1440, 900, false, false), scenes = Array.from({ length: 200 }, (_, i) => momentAt(s, null, (i / 199) * 8 * s.sec).scene);
    expect(scenes).toEqual([...scenes].sort());
    expect(new Set(scenes).size).toBe(9);
  });
});
