import { describe, expect, it } from "vitest";
import type { ChartRead } from "./read";
import { fadedCount, firstStep, gridsNeedWord, nextStep } from "./steps";

/** A 2 × 2 chart read with nothing to settle. */
const read = (over: Partial<ChartRead> = {}): ChartRead => ({
  name: "Owl", w: 2, h: 2, origin: { col: 0, row: 0 }, grids: [], symbols: [], cells: Int32Array.of(0, 0, -1, 0), faded: new Uint8Array(4),
  lines: [], lineStyles: [], stated: { w: 2, h: 2 }, count: null, issues: { conflicts: 0, unplaced: 0, partials: 0 }, ...over,
});
const faded = Uint8Array.of(0, 1, 1, 1);

describe("the steps that settle a chart read from a PDF (SPEC §15.48)", () => {
  it("the grids need a word when they don't add up", () => {
    expect(gridsNeedWord(read())).toBe(false);
    expect(gridsNeedWord(read({ stated: null }))).toBe(false);
    expect(gridsNeedWord(read({ stated: { w: 3, h: 2 } }))).toBe(true);
    expect(gridsNeedWord(read({ stated: { w: 2, h: 3 } }))).toBe(true);
    expect(gridsNeedWord(read({ issues: { conflicts: 1, unplaced: 0, partials: 0 } }))).toBe(true);
    expect(gridsNeedWord(read({ issues: { conflicts: 0, unplaced: 1, partials: 0 } }))).toBe(true);
    // stitches left out are said at the end, not settled here
    expect(gridsNeedWord(read({ issues: { conflicts: 0, unplaced: 0, partials: 5 } }))).toBe(false);
  });

  it("faded cells count where there is a symbol", () => {
    expect(fadedCount(read())).toBe(0);
    expect(fadedCount(read({ faded }))).toBe(2);
  });

  it("opens on the first thing to settle, else at the end", () => {
    expect(firstStep(read({ stated: { w: 3, h: 2 }, faded }), false)).toBe("grids");
    expect(firstStep(read({ faded }), false)).toBe("faded");
    expect(firstStep(read(), false)).toBe("key");
    expect(firstStep(read(), true)).toBe("done");
  });

  it("goes on to the next step with something in it", () => {
    expect(nextStep("grids", read({ faded }), true)).toBe("faded");
    expect(nextStep("grids", read(), true)).toBe("key");
    expect(nextStep("grids", read(), false)).toBe("done");
    expect(nextStep("faded", read({ faded }), true)).toBe("key");
    expect(nextStep("faded", read({ faded }), false)).toBe("done");
    expect(nextStep("key", read({ faded }), true)).toBe("done");
    expect(nextStep("done", read({ faded }), true)).toBe("done");
  });
});
