import { describe, expect, it } from "vitest";
import { mb, mbUp } from "./bytes";

const MB = 1024 * 1024;

describe("megabytes shown", () => {
  it.each([
    [0, 0],
    [1, 0.1],
    [MB / 20, 0.1],
    [MB / 2, 0.5],
    [1.45 * MB, 1.5],
    [9.94 * MB, 9.9],
    [9.96 * MB, 10],
    [10 * MB, 10],
    [12.4 * MB, 12],
    [12.6 * MB, 13],
  ])("%d bytes: %d — one decimal under 10, whole above, at least 0.1", (bytes, shown) => expect(mb(bytes)).toBe(shown));
});

describe("megabytes against a limit ('needs 5 of 3 MB')", () => {
  it.each([
    [0, 1],
    [1, 1],
    [MB, 1],
    [MB + 1, 2],
    [2.2 * MB, 3],
  ])("%d bytes: %d — rounded up, at least 1", (bytes, shown) => expect(mbUp(bytes)).toBe(shown));
});
