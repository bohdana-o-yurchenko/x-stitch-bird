// What a finger means (gesture.ts): only the sums; how the parts follow it is in tests/e2e/parts.spec.ts.
import { describe, expect, it } from "vitest";
import { axisOf, HOLD, resist, scrolled, settle, shouldCommit, speedOf, stepWait, type ScrollSeen } from "./gesture";

describe("axisOf: which way a finger goes", () => {
  it("isn't known in the first 10 px", () => {
    expect(axisOf(0, 0)).toBeNull();
    expect(axisOf(9, 2)).toBeNull();
    expect(axisOf(-3, 9)).toBeNull();
  });
  it("is sideways only when clearly so: a slanted one scrolls the page", () => {
    expect(axisOf(12, 2)).toBe("x");
    expect(axisOf(-12, 7)).toBe("x");
    expect(axisOf(12, 9)).toBe("y");
    expect(axisOf(2, -14)).toBe("y");
  });
});

describe("shouldCommit: let go, does it happen", () => {
  it("past 40 % of the way", () => {
    expect(shouldCommit(161, 400, 0)).toBe(true);
    expect(shouldCommit(160, 400, 0)).toBe(false);
  });
  it("or thrown that way, but not by a twitch", () => {
    expect(shouldCommit(40, 400, 0.6)).toBe(true);
    expect(shouldCommit(40, 400, 0.4)).toBe(false);
    expect(shouldCommit(12, 400, 2)).toBe(false);
  });
  it("never when thrown back, however far it went", () => expect(shouldCommit(300, 400, -0.6)).toBe(false));
  it("never without a way", () => expect(shouldCommit(0, 0, 0)).toBe(false));
});

describe("speedOf: of the last tenth of a second", () => {
  it("is px in a ms, with its direction", () => {
    expect(speedOf([{ at: 0, t: 0 }, { at: 50, t: 100 }])).toBe(0.5);
    expect(speedOf([{ at: 50, t: 0 }, { at: 0, t: 50 }])).toBe(-1);
  });
  it("forgets how it began: a long way, then still, is no throw", () => {
    expect(speedOf([{ at: 0, t: 0 }, { at: 300, t: 100 }, { at: 300, t: 300 }, { at: 300, t: 380 }])).toBe(0);
  });
  it("is none for one point, or two at once", () => {
    expect(speedOf([])).toBe(0);
    expect(speedOf([{ at: 5, t: 5 }])).toBe(0);
    expect(speedOf([{ at: 5, t: 5 }, { at: 9, t: 5 }])).toBe(0);
  });
});

describe("settle: a row let go", () => {
  const row = { width: 400, start: 92, end: 276 };
  it("a little way: back", () => {
    expect(settle(30, 0, row)).toBe("shut");
    expect(settle(-100, 0, row)).toBe("shut");
    expect(settle(0, 0, row)).toBe("shut");
  });
  it("its buttons are seen: they stay", () => {
    expect(settle(60, 0, row)).toBe("start");
    expect(settle(-140, 0, row)).toBe("end");
    expect(settle(-40, -0.8, row)).toBe("end");
  });
  it("pulled right all the way: done at once", () => expect(settle(170, 0, row)).toBe("run"));
  it("a quick short pull only shows the button: nothing is done by chance", () => expect(settle(60, 2, row)).toBe("start"));
  it("on a wide row all the way is a phone's", () => expect(settle(170, 0, { ...row, width: 800 })).toBe("run"));
  it("pulled left all the way it only opens: three actions are there, none is the one", () => expect(settle(-390, -2, row)).toBe("end"));
  it("thrown back: shut", () => expect(settle(-270, 1, row)).toBe("shut"));
  it("a side with nothing on it never opens", () => {
    expect(settle(200, 1, { ...row, start: 0 })).toBe("shut");
    expect(settle(-200, -1, { ...row, end: 0 })).toBe("shut");
  });
});

describe("resist: pulled past where it goes", () => {
  it("follows the finger less and less, and never past the end", () => {
    expect(resist(0, 100)).toBe(0);
    expect(resist(20, 100)).toBeGreaterThan(10);
    expect(resist(20, 100)).toBeLessThan(20);
    expect(resist(100, 100) - resist(80, 100)).toBeLessThan(resist(40, 100) - resist(20, 100));
    expect(resist(5000, 100)).toBeLessThanOrEqual(100);
  });
  it("the other way: none", () => expect(resist(-20, 100)).toBe(0));
});

describe("stepWait: − or + held", () => {
  it("waits, goes by one, then faster, never slower than before", () => {
    expect(stepWait(0)).toBe(HOLD.every);
    expect(stepWait(HOLD.fastAfter)).toBe(HOLD.fast);
    const waits = [0, 300, 600, 900, 1200, 1500, 5000].map(stepWait);
    expect([...waits].sort((a, b) => b - a)).toEqual(waits);
    expect(Math.min(...waits)).toBe(HOLD.fast);
  });
});

describe("scrolled: the bars go away on the way down, and come back on the way up", () => {
  const go = (...tops: number[]) => tops.reduce<ScrollSeen>((seen, top) => scrolled(seen, top, 2000), { top: 0, turn: 0, away: false });
  it("down: away, but not at the very top", () => {
    expect(go(4).away).toBe(false);
    expect(go(40, 80, 120).away).toBe(true);
  });
  it("up by 8 px brings them back; a tremble doesn't", () => {
    expect(go(300, 295).away).toBe(true);
    expect(go(300, 295, 291).away).toBe(false);
    expect(go(300, 291, 295).away).toBe(false);
    expect(go(300, 291, 300).away).toBe(true);
  });
  it("at the top they are always there", () => expect(go(300, 0).away).toBe(false));
  it("the page's end bouncing back doesn't bring them", () => {
    expect(go(1900, 2030, 2000).away).toBe(true);
  });
});
