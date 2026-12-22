import { describe, expect, it } from "vitest";
import { shiftMonth } from "./statsMonths";

describe("shiftMonth", () => {
  it("moves by months", () => {
    expect(shiftMonth("2026-05", 1)).toBe("2026-06");
    expect(shiftMonth("2026-05", -2)).toBe("2026-03");
    expect(shiftMonth("2026-05", 0)).toBe("2026-05");
  });

  it("crosses a year either way", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-03", -15)).toBe("2024-12");
  });

  it("an empty month is not refused: it reads as the year 0, which Date takes for 1900", () => expect(shiftMonth("", 1)).toBe("1900-01"));
});
