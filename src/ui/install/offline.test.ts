import { describe, expect, it } from "vitest";
import { heard, type OfflineCopy } from "./offline";

const none: OfflineCopy = { phase: "none", update: false, done: 0, total: 0 };

describe("the app saved for offline, as the page hears it (quick wins QW7)", () => {
  it("saving n of all, then saved — the first time or a new version", () => {
    const a = heard(none, { type: "sw-progress", update: false, done: 3, total: 40 });
    expect(a).toEqual({ phase: "saving", update: false, done: 3, total: 40 });
    expect(heard(a, { type: "sw-saved", update: false, done: 40, total: 40 })).toEqual({ phase: "saved", update: false, done: 40, total: 40 });
    expect(heard(none, { type: "sw-progress", update: true, done: 1, total: 40 }).update).toBe(true);
  });

  it("failed is kept, with how far it got; anything else said changes nothing", () => {
    expect(heard(none, { type: "sw-failed", update: false, done: 12, total: 40 })).toMatchObject({ phase: "failed", done: 12 });
    expect(heard(none, { type: "skip-waiting" })).toBe(none);
  });
});
