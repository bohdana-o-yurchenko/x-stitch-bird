import { describe, expect, it } from "vitest";
import { currencySign, formatAgo, formatDate, formatMoney, formatNumber } from "./format";

/* Dates and numbers as shown: English the British way (day first, 24 h), Ukrainian as written — never US order. */

const at = new Date(2026, 11, 15, 17, 3).getTime();
const clean = (s: string) => s.replace(/[  ]/g, " ");

describe("formatDate", () => {
  it("English: day before month, 24-hour time", () => {
    expect(formatDate("2026-12-15", "day", "en")).toBe("15 Dec 2026");
    expect(formatDate("2026-12-15", "dayLong", "en")).toBe("15 December 2026");
    expect(formatDate("2026-12-15", "dayShort", "en")).toBe("15 Dec");
    expect(formatDate("2026-12-15", "dayShort", "en", { year: true })).toBe("15 Dec 2026");
    expect(formatDate("2026-12-15", "dayMonth", "en")).toBe("15 December");
    expect(formatDate("2026-12-15", "weekday", "en")).toBe("Tue 15 December");
    expect(formatDate("2026-12", "month", "en")).toBe("December 2026");
    expect(formatDate("2026-12", "monthShort", "en", { year: true })).toBe("Dec 26");
    expect(formatDate(at, "time", "en")).toBe("17:03");
    expect(formatDate(at, "dateTime", "en")).toBe("15 Dec 2026, 17:03");
    expect(formatDate(at, "dateTime", "en", { year: false })).toBe("15 Dec, 17:03");
  });

  it("Ukrainian", () => {
    expect(clean(formatDate("2026-12-15", "day", "uk"))).toBe("15 груд. 2026 р.");
    expect(clean(formatDate(at, "dateTime", "uk"))).toBe("15 груд. 2026 р., 17:03");
    expect(formatDate(at, "time", "uk")).toBe("17:03");
  });

  it("a calendar day is the same day wherever it's read", () => {
    expect(formatDate("2026-01-01", "day", "en")).toBe("1 Jan 2026");
    expect(formatDate("2026-12-31", "day", "en")).toBe("31 Dec 2026");
  });
});

describe("numbers", () => {
  it("in the page's language", () => {
    expect(formatNumber(12345, "en")).toBe("12,345");
    expect(clean(formatNumber(12345, "uk"))).toBe("12 345");
    expect(formatNumber(2.5, "uk")).toBe("2,5");
  });

  it("money keeps its usual sign", () => {
    expect(formatMoney(12, "USD", "en")).toBe("$12");
    expect(formatMoney(12.5, "USD", "en")).toBe("$12.50");
    expect(currencySign("UAH", "uk")).toBe("₴");
  });

  it("relative times", () => {
    expect(formatAgo(at - 2 * 3600_000, at, "en")).toBe("2 hours ago");
    expect(formatAgo(at - 86400_000, at, "en")).toBe("yesterday");
  });
});
