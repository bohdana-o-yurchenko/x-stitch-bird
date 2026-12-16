"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { BEAD_CATALOGUES, libraryColor, THREAD_CATALOGUES } from "@/core/catalog/catalog";
import { closeness, inOtherBrands, seriesOf, similar, SIMILAR } from "@/core/catalog/colourInfo";
import { makeColor, type ColorEntry } from "@/core/color/colorEntry";
import { deltaE2000 } from "@/core/color/colorMath";
import type { CustomColor } from "@/core/pattern/types";
import type { Plan } from "@/core/projects/plan";
import type { BeadNeed, FabricNeed, ThreadNeed } from "@/core/projects/projects";
import { availableTo, coverOf, needAs, skeinsOf, stashFirst } from "@/core/projects/swap";
import { colourStocks } from "@/core/stash/views";
import { BUILT_IN_THREAD_BRANDS } from "@/core/pattern/brands";
import { formatNumber } from "../kit";
import { useStash } from "../stash/useStash";
import { countBy } from "../threads/MaterialsNav";
import { filterItems, type Item } from "../threads/inventoryView";

export type PickKind = "thread" | "bead";

/** Offered above the list, at most. */
const CLOSEST = 4;

export interface ColourPick {
  kind: PickKind;
  first: PickKind;
  own: readonly CustomColor[];
  /** The colour being replaced; none: one is added. */
  of?: ThreadNeed | BeadNeed;
  /** What the projects hold of each colour (free = what's not set aside). */
  held?: Plan["held"];
  /** The project it's for: what it holds itself is still its to use. */
  project?: { id: string; fabric?: Pick<FabricNeed, "count" | "base"> };
}

/** The colour picker's state and figures: the catalogue of a kind, filtered; with a colour to replace, nearest first. */
export function useColourPick({ kind: first, own, of, held, project }: Omit<ColourPick, "kind" | "first"> & { kind: PickKind }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const { items: stash } = useStash();
  const [kind, setKind] = useState<PickKind>(first);
  const [brand, setBrand] = useState<string | null>(null);
  const [series, setSeries] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [inStash, setInStash] = useState(false);
  const [picked, setPicked] = useState<ColorEntry | null>(null);

  const target = useMemo(() => (of ? makeColor({ id: of.ref, kind: first, brand: of.brand, code: of.code, name: of.name, hex: of.hex, order: 0 }) : null), [of, first]);
  const catalogues = kind === "thread" ? THREAD_CATALOGUES : BEAD_CATALOGUES;
  const builtIn = kind === "thread" ? BUILT_IN_THREAD_BRANDS : Object.keys(BEAD_CATALOGUES);
  const stocks = useMemo(() => colourStocks(kind, null, stash?.values() ?? [], (ref) => libraryColor(ref) ?? undefined), [stash, kind]);
  const stashRefs = useMemo(() => new Set([...(stash?.values() ?? [])].filter((i) => i.what === kind).map((i) => i.ref)), [stash, kind]);
  const have = (ref: string) => stocks.get(ref)?.have ?? 0;
  const free = (ref: string) => availableTo(held?.get(ref), have(ref), project?.id);
  const amount = (n: number) => `${formatNumber(n, locale)} ${t(kind === "thread" ? "unitM" : "unitBeads")}`;

  // the catalogue and one's own — nearest to the replaced colour first, when there's one
  const items = useMemo<(Item & { d: number })[]>(() => {
    const all = [
      ...Object.values(catalogues).flat().map((entry) => ({ entry, own: null })),
      ...own.filter((c) => c.kind === kind).map((c, i) => ({ entry: makeColor({ id: c.id, kind: c.kind, brand: c.brand, code: c.code, name: c.name, hex: c.hex, order: 1e6 + i, ...(c.series ? { series: c.series } : {}) }), own: c })),
    ].filter((i) => i.entry.id !== of?.ref);
    return target ? all.map((i) => ({ ...i, d: deltaE2000(target.lab, i.entry.lab) })).sort((a, b) => a.d - b.d) : all.map((i) => ({ ...i, d: 0 }));
  }, [catalogues, own, kind, of?.ref, target]);
  const keep = (i: Item) => !inStash || stashRefs.has(i.entry.id);
  const counts = new Map<string, number>(builtIn.map((b) => [b, 0]));
  for (const i of items) if (keep(i)) counts.set(i.entry.brand, (counts.get(i.entry.brand) ?? 0) + 1);
  const brands = [...counts].sort(([a], [b]) => (builtIn.includes(a) ? builtIn.indexOf(a) : 99) - (builtIn.includes(b) ? builtIn.indexOf(b) : 99) || a.localeCompare(b));
  const seriesOfBrand = (b: string) => {
    const list = countBy(items, (i) => (i.entry.brand === b && keep(i) ? seriesOf(i.entry) : null));
    return list.length > 1 ? list : [];
  };
  const branches = brand ? seriesOfBrand(brand) : [];
  const inSeries = branches.some(([x]) => x === series) ? series : null;
  const shown = filterItems(items.filter(keep), { brand, onlyMine: false, family: null, series: inSeries, query });

  // closest: the makers' equivalents and close ones of a catalogue colour, and what's near in the stash
  const closest = useMemo(() => {
    if (!of) return [];
    const e = libraryColor(of.ref);
    const same = e && e.kind === kind ? e : null;
    const near = [
      ...(same ? inOtherBrands(same, catalogues).filter((m) => m.how === "chart" || m.d < SIMILAR).map((m) => ({ entry: m.entry, chart: m.how === "chart" })) : []),
      ...(same ? similar(same, catalogues[same.brand] ?? [], 6).close.map((x) => ({ entry: x.entry, chart: false })) : []),
      ...items.filter((i) => stashRefs.has(i.entry.id) && i.d < 2 * SIMILAR).map((i) => ({ entry: i.entry, chart: false })),
    ];
    // a colour of another kind has no charts: the nearest of all
    if (!same) near.push(...items.slice(0, CLOSEST).map((i) => ({ entry: i.entry, chart: false })));
    const seen = new Set<string>([of.ref]);
    const list = near.filter((x) => !seen.has(x.entry.id) && !!seen.add(x.entry.id))
      .map((x) => ({ entry: x.entry, d: deltaE2000(target!.lab, x.entry.lab), how: x.chart ? "chart" as const : closeness(deltaE2000(target!.lab, x.entry.lab)), free: free(x.entry.id) }));
    return stashFirst(list, CLOSEST);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [of, kind, catalogues, items, stashRefs, stash, held, target]);

  const needed = of ? needAs(of, kind, project?.fabric) : 0;
  return {
    kind, brand, series: inSeries, query, inStash, picked, brands, branches, seriesOfBrand, shown, closest, stashCount: stash ? stashRefs.size : null,
    setPicked, setQuery, setSeries, setInStash,
    setBrand: (b: string | null) => {
      setBrand(b);
      setSeries(null);
    },
    setKind: (k: PickKind) => {
      setKind(k);
      setBrand(null);
      setSeries(null);
      setPicked(null);
    },
    clear: () => {
      setBrand(null);
      setSeries(null);
      setQuery("");
      setInStash(false);
    },
    /** A colour's free amount in words; none free: null. */
    freeText: (ref: string) => (free(ref) > 0 ? amount(free(ref)) : null),
    /** The replaced colour's figures. */
    replaced: of ? {
      needs: amount(needed),
      skeins: kind === "thread" ? skeinsOf(needed, of.brand) : null,
      have: amount(have(of.ref)),
      short: amount(coverOf(needed, free(of.ref)).short),
    } : null,
    /** What picking it would give. */
    cover: picked && of ? ((c) => ({ inStash: c.inStash > 0 ? amount(c.inStash) : null, short: c.short > 0 ? amount(c.short) : null }))(coverOf(needed, free(picked.id))) : null,
  };
}
