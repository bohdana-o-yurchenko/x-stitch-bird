import { describe, expect, it } from "vitest";
import { mbCeil, mbOneDecimal, mbRound, mbUp } from "./bytes";

// each against the formula it replaced
const MB = 1024 * 1024;
const sizes = [0, 1, 1000, MB / 20, MB / 10, MB / 2, MB - 1, MB, MB + 1, 1.45 * MB, 2.5 * MB, 9.96 * MB, 10 * MB, 123_456_789, 2 ** 31];

describe("megabytes", () => {
  it.each(sizes)("of %d bytes", (n) => {
    expect(mbOneDecimal(n)).toBe(n ? Math.max(0.1, Math.round(n / (MB / 10)) / 10) : 0);
    expect(mbUp(n)).toBe(Math.max(1, Math.ceil(n / MB)));
    expect(mbCeil(n)).toBe(Math.ceil(n / MB));
    expect(mbRound(n)).toBe(Math.round(n / MB));
  });
});
