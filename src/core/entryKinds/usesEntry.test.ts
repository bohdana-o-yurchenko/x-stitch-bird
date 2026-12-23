import { describe, expect, it } from "vitest";
import { USES_ENTRY } from "./usesEntry";

describe("tools that put the active entry on the chart", () => {
  it("drawing tools do", () => {
    for (const tool of ["pencil", "fill", "backstitch", "knot", "special"]) expect(USES_ENTRY.has(tool)).toBe(true);
  });
  it("the others don't", () => {
    for (const tool of ["eraser", "picker", "select"]) expect(USES_ENTRY.has(tool)).toBe(false);
  });
});
