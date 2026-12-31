import { describe, expect, it } from "vitest";
import { DMC_BY_CODE, libraryColor } from "../catalog/catalog";
import { addOrdered, amountParts, beadCount, cancelOrder, receive, beadUnit, canTake, cleanStashItem, emptyBead, emptyThread, exactly, isEmpty, SCRAP_BEADS, step, stepsFor, threadMetres, type BeadStash, type ThreadStash } from "./stash";

const dmc310 = DMC_BY_CODE.get("310")!;

describe("my stash (SPEC §15.70)", () => {
  it("floss: + skein, + 1 m, + 0.5 m; usable metres by the brand's skein", () => {
    let t: ThreadStash = emptyThread("dmc:310");
    t = step(step(step(step(t, "skein"), "skein"), "metre"), "half") as ThreadStash;
    expect([t.skeins, t.metres]).toEqual([2, 1.5]);
    expect(threadMetres(t, dmc310)).toBe(17.5);
    expect(threadMetres({ ...t, skeins: 1, metres: 0 }, libraryColor("madeira:0101") ?? { brand: "Madeira" })).toBe(10);
    expect(amountParts(t)).toEqual([["skein", 2], ["metre", 1.5]]);
    expect(stepsFor(t, dmc310)).toEqual(["skein", "metre", "half"]);
    expect(step(t, "skein", -5)).toMatchObject({ skeins: 0 });
  });

  it("exactly N (redesign L6): skeins alone, or the metres beside the skeins — as steps, nothing when it's that already", () => {
    const t: ThreadStash = { ...emptyThread("dmc:310"), skeins: 3, metres: 2.5, ordered: { skeins: 1 } };
    const five = exactly(t, "whole", 5, dmc310);
    expect(five.item).toMatchObject({ skeins: 5, metres: 0, ordered: { skeins: 1 } });
    expect(five.steps).toEqual([["metre", -2.5], ["skein", 2]]);
    expect(exactly(t, "whole", 0, dmc310).item).toMatchObject({ skeins: 0, metres: 0 });
    // fewer metres never open a skein
    expect(exactly(t, "part", 0.5, dmc310).item).toMatchObject({ skeins: 3, metres: 0.5 });
    expect(exactly(t, "part", 7, dmc310).item).toMatchObject({ skeins: 3, metres: 7 });
    expect(exactly(t, "part", 2.5, dmc310).steps).toEqual([]);
    expect(exactly(t, "whole", -1, dmc310).item).toMatchObject({ skeins: 0, metres: 0 });
  });

  it("exactly N beads: packs or grams alone, or the loose ones beside them (leftovers are loose too)", () => {
    const seed: BeadStash = { ...emptyBead("bead:00557"), packs: 2, loose: 10, scraps: 1 }, e = { brand: "Mill Hill", pack: 165 };
    expect(exactly(seed, "whole", 4, e).item).toMatchObject({ packs: 4, loose: 0, scraps: 0 });
    expect(exactly(seed, "part", 60, e).item).toMatchObject({ packs: 2, loose: 60, scraps: 0 });
    const gram: BeadStash = { ...emptyBead("preciosa:13600", "10/0"), grams: 7, loose: 30 }, p = { brand: "Preciosa" };
    expect(exactly(gram, "whole", 20, p).item).toMatchObject({ grams: 20, loose: 0 });
    expect(exactly(gram, "part", 90, p).item).toMatchObject({ grams: 7, loose: 90 });
  });

  it("beads: packs and leftovers for seed beads, pieces for big ones, grams of a size for Preciosa", () => {
    expect(beadUnit({ brand: "Mill Hill", pack: 500 })).toBe("pack");
    expect(beadUnit({ brand: "Mill Hill", pack: 1 })).toBe("piece");
    expect(beadUnit({ brand: "Preciosa" })).toBe("weight");
    const seed = step(step(emptyBead("bead:00557"), "pack"), "scrap") as BeadStash;
    expect(beadCount(seed, { pack: 500 })).toBe(500 + SCRAP_BEADS);
    // said as beads: a few added at a time, and those of an opened pack, are one number
    expect(amountParts({ ...seed, scraps: 2, loose: 5 })).toEqual([["pack", 1], ["bead", 2 * SCRAP_BEADS + 5]]);
    const preciosa = step(emptyBead("preciosa:13600", "10/0"), "grams5") as BeadStash;
    expect([preciosa.grams, beadCount(preciosa, undefined)]).toEqual([5, 455]);
    expect(stepsFor(preciosa, { brand: "Preciosa" })).toEqual(["grams5", "grams10", "scrap"]);
    expect(isEmpty(emptyBead("bead:1"))).toBe(true);
  });

  it("a part taken of a whole opens it: metres of a skein, beads of a pack", () => {
    const one: ThreadStash = { ...emptyThread("dmc:310"), skeins: 1 };
    expect(canTake(one, "metre", dmc310) && canTake(one, "half", dmc310)).toBe(true);
    expect(step(one, "metre", -1, dmc310)).toMatchObject({ skeins: 0, metres: 7 });
    expect(step({ ...one, metres: 0.5 }, "metre", -1, dmc310)).toMatchObject({ skeins: 0, metres: 7.5 });
    // Madeira's skein is 10 m; loose metres go first
    expect(step(one, "half", -1, { brand: "Madeira" })).toMatchObject({ skeins: 0, metres: 9.5 });
    expect(step({ ...one, metres: 2 }, "metre", -1, dmc310)).toMatchObject({ skeins: 1, metres: 1 });
    // the last of it
    expect(step({ ...one, skeins: 0, metres: 0.5 }, "metre", -1, dmc310)).toMatchObject({ skeins: 0, metres: 0 });
    expect(canTake(emptyThread("dmc:310"), "half", dmc310)).toBe(false);
    const pack: BeadStash = { ...emptyBead("bead:1"), packs: 1 };
    expect(step(pack, "scrap", -1, { pack: 500 })).toMatchObject({ packs: 0, loose: 500 - SCRAP_BEADS });
    expect(step(pack, "piece", -1, { pack: 4 })).toMatchObject({ packs: 0, loose: 3 });
    // Preciosa: out of the grams, by the size (10/0: 91 a gram); the last of them; what's loose goes first
    const grams: BeadStash = { ...emptyBead("preciosa:1", "10/0"), grams: 5 };
    expect(canTake(grams, "scrap", { brand: "Preciosa" })).toBe(true);
    expect(step(grams, "scrap", -1, { brand: "Preciosa" })).toMatchObject({ grams: 4.67, loose: 0 });
    expect(step({ ...grams, size: "6/0" }, "scrap", -1, {})).toMatchObject({ grams: 2.69 });
    expect(step({ ...grams, grams: 0.1 }, "scrap", -1, {})).toMatchObject({ grams: 0 });
    expect(step({ ...grams, scraps: 1 }, "scrap", -1, {})).toMatchObject({ grams: 5, scraps: 0 });
    // how many are in the pack isn't known: it stays whole
    expect(canTake(pack, "scrap", {})).toBe(false);
    // leftovers first, then what else there is: 90 beads out of 30 left over and 100 loose
    expect(step({ ...pack, packs: 0, scraps: 1, loose: 100 }, "scrap", -3, { pack: 165 })).toMatchObject({ scraps: 0, loose: 40, packs: 0 });
    expect(step({ ...pack, packs: 1, scraps: 1, loose: 0 }, "scrap", -2, { pack: 165 })).toMatchObject({ scraps: 0, loose: 135, packs: 0 });
    expect(step({ ...pack, packs: 0, scraps: 3, loose: 5 }, "scrap", -2, { pack: 165 })).toMatchObject({ scraps: 1, loose: 5 });
  });

  it("only well-formed entries are kept", () => {
    expect(cleanStashItem({ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 2, metres: 1.5, note: "  box 3 " })).toEqual({ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 2, metres: 1.5 });
    expect(cleanStashItem({ id: "stash:p", what: "fabric", ref: "fabric:zweigart-3835/101", w: 50, h: 70 })).toMatchObject({ w: 50, h: 70 });
    expect(cleanStashItem({ id: "stash:p", what: "fabric", ref: "fabric:a", w: 50, h: 70, ordered: true })).toMatchObject({ ordered: true });
    expect(cleanStashItem({ id: "stash:p", what: "fabric", ref: "fabric:a", w: 50, h: 70, ordered: "x" })).not.toHaveProperty("ordered");
    for (const bad of [{ id: "x", what: "thread", ref: "dmc:310", skeins: 1, metres: 0, scraps: 0 }, { id: "stash:a", what: "thread", ref: "dmc:310", skeins: -1, metres: 0, scraps: 0 }, { id: "stash:a", what: "bead", ref: "b", packs: 1, size: "99/0" }, { id: "stash:a", what: "fabric", ref: "f", w: 0, h: 10 }, { id: "stash:a", what: "needle", ref: "n" }])
      expect(cleanStashItem(bad)).toBeNull();
  });
});

describe("orders on their way", () => {
  it("adds to what is already coming; received or cancelled, nothing is on its way", () => {
    const b = addOrdered(addOrdered(emptyThread("dmc:310"), { skeins: 1 }), { skeins: 1 });
    expect(b).toMatchObject({ ordered: { skeins: 2 } });
    expect(receive(b)).toMatchObject({ skeins: 2 });
    expect(receive(b)).not.toHaveProperty("ordered");
    expect(cancelOrder(b)).not.toHaveProperty("ordered");
    expect(cleanStashItem({ ...b, orderedAt: 5 })).not.toHaveProperty("orderedAt");
  });
});
