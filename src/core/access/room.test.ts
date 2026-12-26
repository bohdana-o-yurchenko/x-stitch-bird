import { describe, expect, it } from "vitest";
import { canAddBytes, canAddPattern, OVERSHOOT, roomLevel, roomShare } from "./room";

const MB = 1024 * 1024, max = 150 * MB;

describe("room in an account (quick wins QW5, D3)", () => {
  it("patterns: a hard number — 19 of 20 takes one more, 20 of 20 none", () => {
    expect(canAddPattern({ patterns: 19, maxPatterns: 20 })).toEqual({ ok: true });
    expect(canAddPattern({ patterns: 20, maxPatterns: 20 })).toEqual({ ok: false, reason: "patterns", used: 20, max: 20 });
    expect(canAddPattern({ patterns: 23, maxPatterns: 20 }).ok).toBe(false);
  });

  it("space: the last one may go over by at most 5 MB", () => {
    expect(OVERSHOOT).toBe(5 * MB);
    const almost = { bytes: max - 1, maxBytes: max };
    expect(canAddBytes(almost, 5 * MB + 1).ok).toBe(true);
    expect(canAddBytes(almost, 5 * MB + 2).ok).toBe(false);
    expect(canAddBytes({ bytes: 149 * MB, maxBytes: max }, 4 * MB).ok).toBe(true);
    expect(canAddBytes({ bytes: 149 * MB, maxBytes: max }, 6 * MB + 1).ok).toBe(false);
    // a 200 MB file near the limit: refused, never 199 MB over
    expect(canAddBytes({ bytes: 149 * MB, maxBytes: max }, 200 * MB)).toEqual({ ok: false, reason: "space", used: 149 * MB, max, size: 200 * MB });
  });

  it("space: once at or over the limit, nothing more — however small", () => {
    expect(canAddBytes({ bytes: max, maxBytes: max }, 1).ok).toBe(false);
    expect(canAddBytes({ bytes: max + 3 * MB, maxBytes: max }, 1).ok).toBe(false);
    expect(canAddBytes({ bytes: 0, maxBytes: max }, 100 * MB).ok).toBe(true);
  });

  it("how full: the fuller of the two, never past 1", () => {
    expect(roomShare({ patterns: 10, maxPatterns: 20, bytes: 120 * MB, maxBytes: max })).toBeCloseTo(0.8);
    expect(roomShare({ patterns: 20, maxPatterns: 20, bytes: 0, maxBytes: max })).toBe(1);
    expect(roomShare({ patterns: 0, maxPatterns: 20, bytes: max + MB, maxBytes: max })).toBe(1);
  });

  it("nearly full only over 75 %, full at the limit (redesign L12)", () => {
    expect([0, 0.5, 0.75, 0.76, 0.99, 1].map(roomLevel)).toEqual(["ok", "ok", "ok", "high", "high", "full"]);
    // 15 of 20 designs is 75 %: not yet; the 16th says so
    const share = (patterns: number) => roomShare({ patterns, maxPatterns: 20, bytes: 0, maxBytes: max });
    expect([15, 16].map((n) => roomLevel(share(n)))).toEqual(["ok", "high"]);
  });
});
