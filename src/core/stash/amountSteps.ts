import { skeinMetres } from "../calculator/skeins";
import type { ColorEntry } from "../color/colorEntry";
import type { Amount, AmountKind } from "./amount";
import { beadUnit, DEFAULT_PRECIOSA_SIZE, PRECIOSA_SIZES, SCRAP_BEADS, step, type BeadStash, type StashStep, type ThreadStash } from "./stash";

/*
 * More and less of a colour in the stash (SPEC §15.86): the columns a row's amount is slid along, what of them can be taken,
 * and what is typed with a sign. All of it is made of the stash's steps, so two devices that both add keep both.
 */

type Item = ThreadStash | BeadStash;
/** What the steps look up: a floss's brand (its skein's length), a bead's pack. */
type Of = Partial<Pick<ColorEntry, "brand" | "pack">>;

/** Sideways in the slide: what is added or taken. Farther: how many of it. */
export interface AmountColumn {
  step: StashStep;
  /** What `counts` count: the words are `amount_…`. */
  unit: "skein" | "metre" | "pack" | "bead" | "grams";
  counts: readonly number[];
  /** Of `unit` in one `step`. */
  by: number;
}

/** What a colour is counted in. */
export const amountKind = (what: Item["what"], e: Pick<ColorEntry, "brand" | "pack">): AmountKind => (what === "thread" ? "thread" : beadUnit(e) === "weight" ? "gram" : "bead");

/** Whole skeins (packs, grams) and what is loose beside them (leftovers counted among loose beads). */
export const amountOf = (item: Item, kind: AmountKind): Amount =>
  item.what === "thread" ? { whole: item.skeins, part: item.metres } : { whole: kind === "gram" ? (item.grams ?? 0) : item.packs, part: item.loose + item.scraps * SCRAP_BEADS };

const upTo = (n: number, by = 1, from = by) => Array.from({ length: n }, (_, i) => from + i * by);
const PACKS: AmountColumn = { step: "pack", unit: "pack", counts: upTo(5), by: 1 };
const BEADS: AmountColumn = { step: "scrap", unit: "bead", counts: upTo(5, SCRAP_BEADS), by: SCRAP_BEADS };
const FLOSS: readonly AmountColumn[] = [
  { step: "skein", unit: "skein", counts: upTo(5), by: 1 }, { step: "metre", unit: "metre", counts: upTo(7), by: 1 }, { step: "metre", unit: "metre", counts: upTo(7, 1, 0.5), by: 1 },
];

/** The columns of a kind, the biggest step first, as on the colour's card. Beads by 30: only fewer than a pack holds. */
export function amountColumns(kind: AmountKind, e: Pick<ColorEntry, "brand" | "pack">): readonly AmountColumn[] {
  if (kind === "thread") return FLOSS;
  if (kind === "gram") return [{ step: "grams5", unit: "grams", counts: upTo(6, 5), by: 5 }, BEADS];
  if (beadUnit(e) === "piece") return [PACKS, { step: "piece", unit: "bead", counts: upTo(7), by: 1 }];
  const { pack } = e, counts = pack === undefined ? BEADS.counts : BEADS.counts.filter((n) => n < pack);
  return [PACKS, { ...BEADS, counts }];
}

const perGram = (item: BeadStash) => PRECIOSA_SIZES[item.size ?? DEFAULT_PRECIOSA_SIZE];

/** The most that can be taken of a step, in its column's unit: a part of a whole opens it, loose metres are no skein. */
export function mostOf(item: Item, s: StashStep, e: Of): number {
  if (item.what === "thread") return s === "skein" ? item.skeins : item.metres + item.skeins * skeinMetres({ brand: e.brand ?? "" });
  if (s === "pack") return item.packs;
  if (s === "grams5" || s === "grams10") return item.grams ?? 0;
  const open = item.loose + item.packs * (e.pack ?? 0);
  return s === "piece" ? open : open + item.scraps * SCRAP_BEADS + Math.floor((item.grams ?? 0) * perGram(item));
}

export interface AmountSlide {
  columns: readonly AmountColumn[];
  /** How many of a column's counts there are to take. */
  depth: (column: number) => number;
  /** What there would be: a column's count more (`by` 1), or less. */
  after: (column: number, at: number, by: 1 | -1) => Amount;
}

/** The step that a count of a column is, with how many of it. */
export const stepAt = (c: AmountColumn, at: number, by: 1 | -1): [StashStep, number] => [c.step, (by * c.counts[at]!) / c.by];

/** Sliding the amount of one colour. */
export function amountSlide(item: Item, kind: AmountKind, e: Pick<ColorEntry, "brand" | "pack">): AmountSlide {
  const columns = amountColumns(kind, e);
  return {
    columns,
    depth: (c) => {
      const { step: s, counts } = columns[c]!, most = mostOf(item, s, e);
      return counts.filter((n) => n <= most).length;
    },
    after: (c, at, by) => amountOf(step(item, ...stepAt(columns[c]!, at, by), e), kind),
  };
}

/**
 * What was typed with a sign, as steps: `moved` is how much that really is — never more is taken than there is. No steps:
 * nothing changes.
 */
export function typedSteps(item: Item, kind: AmountKind, by: 1 | -1, typed: Amount, e: Pick<ColorEntry, "brand" | "pack">): { steps: [StashStep, number][]; moved: Amount } {
  const steps: [StashStep, number][] = [];
  let now = item;
  const go = (s: StashStep, n: number) => {
    if (!n) return;
    steps.push([s, n]);
    now = step(now, s, n, e);
  };
  const whole: StashStep = kind === "thread" ? "skein" : kind === "gram" ? "grams5" : "pack", part: StashStep = kind === "thread" ? "metre" : "piece";
  const real = (s: StashStep, n: number) => (by > 0 ? n : Math.min(n, mostOf(now, s, e)));
  const moved: Amount = { whole: real(whole, typed.whole), part: 0 };
  go(whole, (by * moved.whole) / (kind === "gram" ? 5 : 1));
  moved.part = real(kind === "thread" ? "metre" : "scrap", typed.part);
  if (by > 0 || now.what === "thread") go(part, by * moved.part);
  else takeLoose(now, moved.part, kind, go);
  return { steps, moved };
}

/** Beads by the piece: the loose ones, then leftovers (what is over of the last one stays loose), then an open pack or the grams. */
function takeLoose(item: BeadStash, n: number, kind: AmountKind, go: (s: StashStep, n: number) => void) {
  const scraps = n > item.loose ? Math.min(item.scraps, Math.ceil((n - item.loose) / SCRAP_BEADS)) : 0, rest = n - scraps * SCRAP_BEADS;
  if (rest < 0) go("piece", -rest);
  go("scrap", -scraps);
  if (rest <= 0) return;
  const loose = kind === "gram" ? Math.min(rest, item.loose) : rest;
  go("piece", -loose);
  go("grams5", -(rest - loose) / perGram(item) / 5);
}
