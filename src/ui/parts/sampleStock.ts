import type { AmountKind } from "@/core/stash/amount";
import { amountOf, amountSlide, stepAt, typedSteps } from "@/core/stash/amountSteps";
import { emptyBead, emptyThread, exactly, step, type BeadStash, type StashStep, type ThreadStash } from "@/core/stash/stash";
import type { AmountKnobProps } from "../stash/AmountKnob";

type Item = ThreadStash | BeadStash;
const OF: Record<AmountKind, { brand: string; pack?: number }> = { thread: { brand: "DMC" }, bead: { brand: "Miyuki", pack: 165 }, gram: { brand: "Preciosa" } };
const STEPS: Record<AmountKind, [StashStep, StashStep]> = { thread: ["skein", "metre"], bead: ["pack", "scrap"], gram: ["grams5", "scrap"] };

/** A colour's stash for the boards: so many skeins (packs, grams) and so much loose. */
export const stockItem = (kind: AmountKind, whole: number, part = 0): Item =>
  kind === "thread" ? { ...emptyThread("dmc:310"), skeins: whole, metres: part } : { ...emptyBead("b:1", kind === "gram" ? "10/0" : undefined), packs: kind === "gram" ? 0 : whole, loose: part, ...(kind === "gram" && { grams: whole }) };

/** The amount of a `StockRow` by the app's own rules; `set` gets what there is after a change. */
export function stockAmount(item: Item, kind: AmountKind, set: (next: Item) => void): Pick<AmountKnobProps, "kind" | "amount" | "pack" | "slide" | "onSet" | "onStep" | "onSlide" | "onTyped"> {
  const e = OF[kind], slide = amountSlide(item, kind, e), go = (steps: readonly [StashStep, number][]) => set(steps.reduce((i, [s, n]) => step(i, s, n, e), item));
  return {
    kind, amount: amountOf(item, kind), pack: e.pack, slide,
    onSet: (a) => set(exactly(exactly(item, "whole", a.whole, e).item, "part", a.part, e).item),
    onStep: (by, small) => go([[STEPS[kind][small ? 1 : 0], by]]),
    onSlide: async (c, at, by) => go([stepAt(slide.columns[c]!, at, by)]),
    onTyped: (by, a) => go(typedSteps(item, kind, by, a, e).steps),
  };
}
