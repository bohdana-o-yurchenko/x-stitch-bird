import { describe, expect, it } from "vitest";
import { cleanProject, newProject, type Needs } from "../projects/projects";
import { cleanProjectPrices, type ProjectPrices } from "../projects/projectPrices";
import type { ToBuy } from "../projects/plan";
import { beadPriceKey, cleanPriceRecord, costOf, keysOf, needsLines, toBuyLines } from "./prices";
import { PRECIOSA_SIZES, DEFAULT_PRECIOSA_SIZE } from "./stash";

const prices: ProjectPrices = { currency: "UAH", floss: { DMC: 45 }, beads: { "Mill Hill/Glass Seed": 60, Preciosa: 4 }, own: { "custom:a": 30 }, fabric: 300, items: { "chk:frame001": 250 } };
const thread = (ref: string, metres: number, brand = "DMC") => ({ ref, brand, code: ref.split(":")[1]!, name: "", hex: "#000000", metres });

describe("a project's prices (BACKLOG B56)", () => {
  it("kept in the project, cleaned: what isn't a price left out, no currency none at all", () => {
    expect(cleanProjectPrices(prices)).toEqual(prices);
    expect(cleanProjectPrices({ currency: "EUR", floss: { DMC: 45.678, X: -1, Y: "3" }, fabric: 0, own: [] })).toEqual({ currency: "EUR", floss: { DMC: 45.68 } });
    for (const bad of [null, {}, { currency: "XYZ", floss: { DMC: 1 } }]) expect(cleanProjectPrices(bad)).toBeNull();
    const p = { ...newProject(undefined, "Storks"), prices };
    expect(cleanProject(p)?.prices).toEqual(prices);
    expect(cleanProject({ ...p, prices: { currency: "XYZ" } })).not.toHaveProperty("prices");
    // the account's old prices still clean as they did: synced, just not read
    expect(cleanPriceRecord({ id: "price:floss:DMC", table: "floss", key: "DMC", value: 45 })).toMatchObject({ value: 45 });
  });

  it("a shopping list's total: skeins, packs, grams, own colours, the fabric, checklist things; what's on its way left out", () => {
    expect(beadPriceKey({ brand: "Mill Hill", series: "Glass Seed" })).toBe("Mill Hill/Glass Seed");
    const toBuy: ToBuy = {
      threads: [{ need: thread("dmc:310", 10), metres: 10, skeins: 2, projects: [] }, { need: thread("dmc:321", 5), metres: 5, skeins: 1, projects: [] }, { need: thread("custom:a", 8, "Мої"), metres: 8, skeins: 1, projects: [] }],
      beads: [
        { need: { ref: "bead:00020", brand: "Mill Hill", code: "00020", name: "", hex: "#000000", beads: 600, pack: 500 }, beads: 600, packs: 2, projects: [] },
        { need: { ref: "preciosa:x", brand: "Preciosa", code: "x", name: "", hex: "#000000", beads: 910 }, beads: 910, projects: [] },
      ],
      fabrics: [{ need: { base: "fabric", count: 14, w: 40, h: 30 }, project: "p" }],
      extras: [
        { project: "p", extra: { kind: "item", id: "chk:frame001", text: "Frame", state: "get" } },
        { project: "p", extra: { kind: "item", id: "chk:charm001", text: "Charm", state: "get" } },
        { project: "p", extra: { kind: "item", id: "chk:paid0001", text: "Paid", state: "ordered" } },
      ],
    };
    const lines = toBuyLines(toBuy, new Set(["dmc:321"]));
    const c = costOf(lines, prices);
    const grams = Math.ceil(910 / PRECIOSA_SIZES[DEFAULT_PRECIOSA_SIZE]);
    expect(c.total).toBe(2 * 45 + 30 + 2 * 60 + grams * 4 + 300 + 250);
    expect(c.unpriced).toBe(1);
    expect([costOf(lines, undefined).total, costOf(lines, undefined).unpriced]).toEqual([0, 7]);
    // what the dialog asks for: each key once, named
    const keys = keysOf(lines);
    expect(keys.floss.map((l) => l.label)).toEqual(["DMC"]);
    expect(keys.beads.map((l) => [l.label, l.per])).toEqual([["Mill Hill · Glass Seed", "pack"], ["Preciosa", "gram"]]);
    expect(keys.own.map((l) => [l.key, l.label, l.per])).toEqual([["custom:a", "Мої a", "skein"]]);
    expect(keys.items.map((l) => l.label)).toEqual(["Frame", "Charm"]);
    expect(keys.fabric).toHaveLength(1);
  });

  it("all of a project's things — only what isn't in its kit; its blank, every checklist thing", () => {
    const needs: Needs = { threads: [thread("dmc:310", 17)], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 45 } };
    const p = { ...newProject(undefined, "Kit"), needs };
    expect(costOf(needsLines(p), prices).total).toBe(0);
    const own = { ...p, fabric: { from: "stash" as const }, sources: { floss: "stash" as const, beads: "kit" as const } };
    expect(costOf(needsLines(own), prices).total).toBe(3 * 45 + 300);
    const blank = { ...p, needs: null, fabric: { from: "own" as const, base: "plastic" as const }, checklist: [{ id: "chk:frame001", text: "Frame", done: true as const }] };
    expect(costOf(needsLines(blank), prices).total).toBe(300 + 250);
  });
});
