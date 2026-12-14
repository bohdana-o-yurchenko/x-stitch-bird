import { describe, expect, it } from "vitest";
import { newProject, type Needs } from "../projects/projects";
import type { ToBuy } from "../projects/plan";
import { beadPriceKey, cleanPriceRecord, costOf, cutFor, foldPrices, needsLines, noPrices, splitPrices, toBuyLines, wantLines, type Prices } from "./prices";
import { PRECIOSA_SIZES, DEFAULT_PRECIOSA_SIZE } from "./stash";

const prices: Prices = { ...noPrices("UAH"), floss: { DMC: 45 }, beads: { "Mill Hill/Glass Seed": 60, Preciosa: 4 }, fabric: { "35x50": 300 } };
const thread = (ref: string, metres: number) => ({ ref, brand: "DMC", code: ref.slice(4), name: "", hex: "#000000", metres });

describe("prices (BACKLOG B56)", () => {
  it("a record per key and one for the currency: only clean ones kept, folded back into the same prices", () => {
    const records = splitPrices(prices);
    expect(records.map((r) => cleanPriceRecord(r))).toEqual(records);
    expect(foldPrices(records, "EUR")).toEqual(prices);
    expect(foldPrices([], "EUR")).toEqual(noPrices("EUR"));
    expect(cleanPriceRecord({ id: "price:floss:DMC", table: "floss", key: "DMC", value: 45.678 })).toMatchObject({ value: 45.68 });
    for (const bad of [{ id: "prices", currency: "UAH", floss: {}, beads: {}, fabric: {} }, { id: "price:currency", currency: "XYZ" }, { id: "price:floss:DMC", table: "floss", key: "DMC", value: -1 }, { id: "price:floss:X", table: "floss", key: "DMC", value: 1 }])
      expect(cleanPriceRecord(bad)).toBeNull();
  });

  it("a bead takes its series' price (Mill Hill) or its brand's (Preciosa, by the gram); fabric the smallest cut that fits", () => {
    expect(beadPriceKey({ brand: "Mill Hill", series: "Glass Seed" })).toBe("Mill Hill/Glass Seed");
    expect(beadPriceKey({ brand: "Preciosa", series: "Opaque" })).toBe("Preciosa");
    expect(cutFor({ w: 30, h: 22 })).toBe("25x35");
    expect(cutFor({ w: 48, h: 33 })).toBe("35x50");
    expect(cutFor({ w: 80, h: 60 })).toBeNull();
  });

  it("a shopping list's total: skeins, packs, grams, a piece; what has no price counted, what's on its way left out", () => {
    const toBuy: ToBuy = {
      threads: [{ need: thread("dmc:310", 10), metres: 10, skeins: 2, projects: [] }, { need: thread("dmc:321", 5), metres: 5, skeins: 1, projects: [] }],
      beads: [
        { need: { ref: "bead:00020", brand: "Mill Hill", code: "00020", name: "", hex: "#000000", beads: 600, pack: 500 }, beads: 600, packs: 2, projects: [] },
        { need: { ref: "preciosa:x", brand: "Preciosa", code: "x", name: "", hex: "#000000", beads: 910 }, beads: 910, projects: [] },
      ],
      fabrics: [{ need: { base: "fabric", count: 14, w: 40, h: 30 }, project: "p" }, { need: { base: "fabric", count: 14, w: 90, h: 90 }, project: "q" }],
      extras: [],
    };
    const c = costOf(toBuyLines(toBuy, new Set(["dmc:321"])), prices);
    const grams = Math.ceil(910 / PRECIOSA_SIZES[DEFAULT_PRECIOSA_SIZE]);
    expect(c.total).toBe(2 * 45 + 2 * 60 + grams * 4 + 300);
    expect(c.unpriced).toBe(1);
    // nothing priced: all of it unpriced, the keys to ask for
    const none = costOf(toBuyLines(toBuy), noPrices("UAH"));
    expect([none.total, none.unpriced]).toEqual([0, 6]);
    expect(none.missing).toEqual({ floss: ["DMC"], beads: ["Mill Hill/Glass Seed", "Preciosa"], fabric: ["35x50"] });
  });

  it("the list by hand in its own units; a project's materials — only what isn't in its kit", () => {
    expect(costOf(wantLines([{ id: "want:dmc:310", what: "thread", ref: "dmc:310", unit: "skeins", n: 3, at: 1 }, { id: "want:f~a", what: "fabric", ref: "f", w: 30, h: 45, at: 1 }]), prices).total).toBe(3 * 45 + 300);
    const needs: Needs = { threads: [thread("dmc:310", 17)], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 45 } };
    const p = { ...newProject(undefined, "Kit"), needs };
    expect(costOf(needsLines(p), prices).total).toBe(0);
    const own = { ...p, fabric: { from: "stash" as const }, sources: { floss: "stash" as const, beads: "kit" as const } };
    expect(costOf(needsLines(own), prices).total).toBe(3 * 45 + 300);
  });
});
