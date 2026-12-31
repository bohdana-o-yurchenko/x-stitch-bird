import { describe, expect, it } from "vitest";
import { readTyped } from "./amount";
import { amountColumns, amountKind, amountOf, amountSlide, stepAt, typedSteps } from "./amountSteps";
import { cleanStashItem, emptyBead, emptyThread, step, type BeadStash, type ThreadStash } from "./stash";

const DMC = { brand: "DMC" }, SEED = { brand: "Miyuki", pack: 165 }, BIG = { brand: "Mill Hill", pack: 12 }, PRECIOSA = { brand: "Preciosa" };
const floss = (skeins: number, metres = 0): ThreadStash => ({ ...emptyThread("dmc:310"), skeins, metres });
const beads = (x: Partial<BeadStash>): BeadStash => ({ ...emptyBead("b:1"), ...x });
const counts = (...of: Parameters<typeof amountColumns>) => amountColumns(...of).map((c) => [c.unit, ...c.counts]);

describe("the columns of an amount", () => {
  it("floss: skeins, metres, halves", () => {
    expect(counts("thread", DMC)).toEqual([["skein", 1, 2, 3, 4, 5], ["metre", 1, 2, 3, 4, 5, 6, 7], ["metre", 0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5]]);
  });
  it("beads by the pack: by 30, only fewer than a pack holds", () => {
    expect(counts("bead", SEED)).toEqual([["pack", 1, 2, 3, 4, 5], ["bead", 30, 60, 90, 120, 150]]);
    expect(counts("bead", { brand: "x", pack: 90 })[1]).toEqual(["bead", 30, 60]);
    expect(counts("bead", { brand: "x" })[1]).toHaveLength(6);
  });
  it("big beads one by one; by weight 5 g and 30 beads", () => {
    expect(counts("bead", BIG)).toEqual([["pack", 1, 2, 3, 4, 5], ["bead", 1, 2, 3, 4, 5, 6, 7]]);
    expect(counts("gram", PRECIOSA)).toEqual([["grams", 5, 10, 15, 20, 25, 30], ["bead", 30, 60, 90, 120, 150]]);
  });
  it("the kind a colour is counted in", () => {
    expect([amountKind("thread", DMC), amountKind("bead", SEED), amountKind("bead", BIG), amountKind("bead", PRECIOSA)]).toEqual(["thread", "bead", "bead", "gram"]);
  });
});

describe("what can be taken", () => {
  const depths = (item: ThreadStash | BeadStash, kind: "thread" | "bead" | "gram", e: { brand: string; pack?: number }) => {
    const s = amountSlide(item, kind, e);
    return s.columns.map((_, i) => s.depth(i));
  };
  it("metres count the whole skeins too; loose ones are no skein", () => {
    expect(depths(floss(0, 3), "thread", DMC)).toEqual([0, 3, 3]);
    expect(depths(floss(1), "thread", DMC)).toEqual([1, 7, 7]);
    expect(depths(floss(1, 9.5), "thread", DMC)).toEqual([1, 7, 7]);
    expect(depths(floss(0, 0.5), "thread", DMC)).toEqual([0, 0, 1]);
    expect(depths(floss(0), "thread", DMC)).toEqual([0, 0, 0]);
  });
  it("beads: leftovers, loose ones, an open pack, grams; a pack of an unknown size isn't opened", () => {
    expect(depths(beads({ packs: 1 }), "bead", SEED)).toEqual([1, 5]);
    expect(depths(beads({ scraps: 1, loose: 40 }), "bead", SEED)).toEqual([0, 2]);
    expect(depths(beads({ packs: 2 }), "bead", { brand: "x" })).toEqual([2, 0]);
    expect(depths(beads({ loose: 3 }), "bead", BIG)).toEqual([0, 3]);
    expect(depths(beads({ size: "10/0", grams: 5 }), "gram", PRECIOSA)).toEqual([1, 5]);
    expect(depths(beads({ size: "10/0", grams: 0.5 }), "gram", PRECIOSA)).toEqual([0, 1]);
  });
  it("everything offered can really be taken", () => {
    for (const [item, kind, e] of [[floss(1, 2.5), "thread", DMC], [beads({ packs: 1, scraps: 1, loose: 20 }), "bead", SEED], [beads({ packs: 1, loose: 2 }), "bead", BIG]] as const) {
      const s = amountSlide(item, kind, e), size = kind === "thread" ? 8 : e === SEED ? 165 : 12, sum = (a: { whole: number; part: number }) => a.whole * size + a.part;
      s.columns.forEach((c, i) => c.counts.slice(0, s.depth(i)).forEach((n, at) => expect(sum(amountOf(item, kind)) - sum(s.after(i, at, -1)), `${c.unit} ${n}`).toBe(n * (i ? 1 : size))));
    }
  });
});

describe("the amount after a step", () => {
  it("adds beside what there is, and a part taken of a whole opens it", () => {
    const s = amountSlide(floss(1, 5.5), "thread", DMC);
    expect(s.after(0, 2, 1)).toEqual({ whole: 4, part: 5.5 });
    expect(s.after(2, 2, 1)).toEqual({ whole: 1, part: 8 }); // no skein is made of loose metres
    expect(amountSlide(floss(1), "thread", DMC).after(1, 1, -1)).toEqual({ whole: 0, part: 6 });
    expect(amountSlide(beads({ scraps: 1, loose: 100 }), "bead", SEED).after(1, 2, -1)).toEqual({ whole: 0, part: 40 });
  });
  it("is one step with its count", () => {
    const [skeins, , halves] = amountColumns("thread", DMC), [grams, by30] = amountColumns("gram", PRECIOSA);
    expect([stepAt(skeins!, 2, 1), stepAt(halves!, 2, 1), stepAt(grams!, 3, 1), stepAt(by30!, 2, -1)]).toEqual([["skein", 3], ["metre", 2.5], ["grams5", 4], ["scrap", -3]]);
  });
});

describe("typed with a sign", () => {
  it("+ adds, − (or a hyphen) takes, a number alone is exactly that", () => {
    expect(readTyped("2", "thread")).toEqual({ by: 0, amount: { whole: 2, part: 0 } });
    expect(readTyped("+3м", "thread")).toEqual({ by: 1, amount: { whole: 0, part: 3 } });
    expect(readTyped(" +2 + 1,5м", "thread")).toEqual({ by: 1, amount: { whole: 2, part: 1.5 } });
    for (const x of ["−1м", "-1m", "– 1 м"]) expect(readTyped(x, "thread")).toEqual({ by: -1, amount: { whole: 0, part: 1 } });
    expect(readTyped("+", "thread")).toEqual({ by: 1, amount: { whole: 0, part: 0 } });
    for (const x of ["+x", "++2", "+2 +"]) expect(readTyped(x, "thread")).toBeNull();
  });
  it("floss: a skein and metres are two steps; no more is taken than there is", () => {
    expect(typedSteps(floss(1), "thread", 1, { whole: 2, part: 1.5 }, DMC)).toEqual({ steps: [["skein", 2], ["metre", 1.5]], moved: { whole: 2, part: 1.5 } });
    expect(typedSteps(floss(1, 1), "thread", -1, { whole: 3, part: 4 }, DMC)).toEqual({ steps: [["skein", -1], ["metre", -1]], moved: { whole: 1, part: 1 } });
    expect(typedSteps(floss(0), "thread", -1, { whole: 1, part: 0 }, DMC)).toEqual({ steps: [], moved: { whole: 0, part: 0 } });
    expect(typedSteps(floss(2), "thread", 1, { whole: 0, part: 0 }, DMC).steps).toEqual([]);
  });
  it("beads: exactly as many go, wherever they are, and what is kept can be stored", () => {
    const all = (i: BeadStash) => i.packs * 165 + i.loose + i.scraps * 30;
    for (const [item, n] of [[beads({ scraps: 2 }), 50], [beads({ scraps: 1, loose: 30 }), 50], [beads({ scraps: 1, packs: 1 }), 50], [beads({ loose: 100, scraps: 1 }), 10], [beads({ scraps: 1 }), 80]] as const) {
      const { steps, moved } = typedSteps(item, "bead", -1, { whole: 0, part: n }, SEED), after = steps.reduce((i, [s, by]) => step(i, s, by, SEED) as BeadStash, item as BeadStash);
      expect(all(after)).toBe(Math.max(0, all(item) - n));
      expect(moved.part).toBe(Math.min(n, all(item)));
      expect(cleanStashItem(after)).toEqual(after);
    }
  });
  it("by weight: grams, and beads out of the grams once the loose ones are gone", () => {
    const item = beads({ size: "10/0", grams: 5, loose: 9 });
    expect(typedSteps(item, "gram", 1, { whole: 7, part: 0 }, PRECIOSA).steps).toEqual([["grams5", 1.4]]);
    const { steps } = typedSteps(item, "gram", -1, { whole: 0, part: 100 }, PRECIOSA), after = steps.reduce((i, [s, by]) => step(i, s, by, PRECIOSA) as BeadStash, item);
    expect(after).toMatchObject({ grams: 4, loose: 0 });
    expect(cleanStashItem(after)).toEqual(after);
  });
});
