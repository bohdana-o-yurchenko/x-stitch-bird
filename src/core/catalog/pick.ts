// Choosing a floss or bead colour from everything there is (SPEC §15.78): the catalogue with one's own, the order by
// closeness to a colour, the brands' counts and the closest ones to offer first. The pickers share these.
import type { ColorEntry } from "../color/colorEntry";
import { makeColor } from "../color/colorEntry";
import { deltaE2000 } from "../color/colorMath";
import type { CustomColor } from "../pattern/types";
import { stashFirst } from "../projects/swap";
import { BEAD_CATALOGUES, libraryColor, matchesQuery, THREAD_CATALOGUES } from "./catalog";
import { closeness, inOtherBrands, similar, SIMILAR, type Closeness } from "./colourInfo";
import { countBy, type Item } from "./inventoryView";

export type PickKind = "thread" | "bead";

const cataloguesOf = (kind: PickKind) => (kind === "thread" ? THREAD_CATALOGUES : BEAD_CATALOGUES);

/** A kind's whole catalogue, then one's own colours of it, in their order. */
export function catalogueWithOwn(kind: PickKind, own: readonly CustomColor[]): Item[] {
  return [
    ...Object.values(cataloguesOf(kind)).flat().map((entry) => ({ entry, own: null })),
    ...own.filter((c) => c.kind === kind).map((c, i) => ({ entry: makeColor({ id: c.id, kind: c.kind, brand: c.brand, code: c.code, name: c.name, hex: c.hex, order: 1e6 + i, ...(c.series ? { series: c.series } : {}) }), own: c })),
  ];
}

/** Each with its distance to `target` (CIEDE2000), the nearest first; no target: as they are, all at 0. */
export function nearestFirst<I extends Item>(items: readonly I[], target: ColorEntry | null): (I & { d: number })[] {
  return target ? items.map((i) => ({ ...i, d: deltaE2000(target.lab, i.entry.lab) })).sort((a, b) => a.d - b.d) : items.map((i) => ({ ...i, d: 0 }));
}

/** How many colours each brand has here, the built-in brands first (in their order, listed with none too), the rest by name. */
export function brandCounts(items: readonly Item[], builtIn: readonly string[]): [string, number][] {
  const counts = new Map<string, number>(builtIn.map((b) => [b, 0]));
  for (const i of items) counts.set(i.entry.brand, (counts.get(i.entry.brand) ?? 0) + 1);
  const rank = (b: string) => (builtIn.includes(b) ? builtIn.indexOf(b) : 99);
  return [...counts].sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b));
}

/** A brand's series as its maker names them (each of Preciosa's finishes) and how many colours each has, when it has several. */
export function makerSeries(items: readonly Item<unknown>[], brand: string): [string, number][] {
  const list = countBy(items, (i) => (!i.own && i.entry.brand === brand && i.entry.series) || null);
  return list.length > 1 ? list : [];
}

/** A brand's colours, narrowed to one of its `makerSeries` and by words (a number, a name, "dmc 310" — not a hex). */
export const ofBrand = <I extends Item<unknown>>(items: readonly I[], { brand, series, query }: { brand: string; series: string | null; query: string }): I[] =>
  items.filter(({ entry: e }) => e.brand === brand && (series === null || e.series === series) && matchesQuery(e, query));

/** What Enter takes in a picker's search: the colour with that very number, else the first listed; nothing typed: nothing. */
export function topPick(items: readonly ColorEntry[], query: string): ColorEntry | undefined {
  const q = query.trim().toLowerCase();
  return q ? (items.find((e) => e.code.toLowerCase() === q) ?? items[0]) : undefined;
}

export interface Closest {
  entry: ColorEntry;
  d: number;
  /** "chart": the makers' own equivalent. */
  how: "chart" | Closeness;
  /** What of it the stash can give. */
  free: number;
}

/**
 * The colours to offer in place of `ref` (drawn as `target`), at most `n`: the makers' equivalents and close ones of a
 * catalogue colour, and what's near in the stash — those the stash can give first. `items`: the list, nearest first.
 */
export function closestTo({ ref, target, kind, items, stashRefs, free, n }: {
  ref: string;
  target: ColorEntry;
  kind: PickKind;
  items: readonly (Item & { d: number })[];
  stashRefs: ReadonlySet<string>;
  free: (ref: string) => number;
  n: number;
}): Closest[] {
  const catalogues = cataloguesOf(kind);
  const e = libraryColor(ref);
  const same = e && e.kind === kind ? e : null;
  const near = [
    ...(same ? inOtherBrands(same, catalogues).filter((m) => m.how === "chart" || m.d < SIMILAR).map((m) => ({ entry: m.entry, chart: m.how === "chart" })) : []),
    ...(same ? similar(same, catalogues[same.brand] ?? [], 6).close.map((x) => ({ entry: x.entry, chart: false })) : []),
    ...items.filter((i) => stashRefs.has(i.entry.id) && i.d < 2 * SIMILAR).map((i) => ({ entry: i.entry, chart: false })),
  ];
  // a colour of another kind has no charts: the nearest of all
  if (!same) near.push(...items.slice(0, n).map((i) => ({ entry: i.entry, chart: false })));
  const seen = new Set<string>([ref]);
  const list = near.filter((x) => !seen.has(x.entry.id) && !!seen.add(x.entry.id)).map((x) => {
    const d = deltaE2000(target.lab, x.entry.lab);
    return { entry: x.entry, d, how: x.chart ? ("chart" as const) : closeness(d), free: free(x.entry.id) };
  });
  return stashFirst(list, n);
}
