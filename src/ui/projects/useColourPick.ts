"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import { closestTo, type PickKind } from "@/core/catalog/pick";
import { makeColor, type ColorEntry } from "@/core/color/colorEntry";
import type { CustomColor } from "@/core/pattern/types";
import type { Plan } from "@/core/projects/plan";
import type { BeadNeed, FabricNeed, ThreadNeed } from "@/core/projects/projects";
import { availableTo, coverOf, needAs, skeinsOf } from "@/core/projects/swap";
import { colourStocks } from "@/core/stash/views";
import { useColourCatalogue } from "../common/useColourCatalogue";
import { formatNumber } from "../kit";
import { useStash } from "../stash/useStash";

export type { PickKind };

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
  const [inStash, setInStash] = useState(false);
  const [picked, setPicked] = useState<ColorEntry | null>(null);

  const target = useMemo(() => (of ? makeColor({ id: of.ref, kind: first, brand: of.brand, code: of.code, name: of.name, hex: of.hex, order: 0 }) : null), [of, first]);
  const stocks = useMemo(() => colourStocks(kind, null, stash?.values() ?? [], (ref) => libraryColor(ref) ?? undefined), [stash, kind]);
  const stashRefs = useMemo(() => new Set([...(stash?.values() ?? [])].filter((i) => i.what === kind).map((i) => i.ref)), [stash, kind]);
  const have = (ref: string) => stocks.get(ref)?.have ?? 0;
  const free = (ref: string) => availableTo(held?.get(ref), have(ref), project?.id);
  const amount = (n: number) => `${formatNumber(n, locale)} ${t(kind === "thread" ? "unitM" : "unitBeads")}`;
  const c = useColourCatalogue({ kind, own, near: target, keep: (i) => !inStash || stashRefs.has(i.entry.id) });

  const closest = useMemo(
    () => (of ? closestTo({ ref: of.ref, target: target!, kind, items: c.all, stashRefs, free, n: CLOSEST }) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [of, kind, c.all, stashRefs, stash, held, target],
  );

  const needed = of ? needAs(of, kind, project?.fabric) : 0;
  return {
    kind, inStash, picked, closest,
    brand: c.brand, series: c.series, query: c.query, brands: c.brands, branches: c.branches, seriesOfBrand: c.seriesOfBrand, shown: c.items,
    stashCount: stash ? stashRefs.size : null,
    setPicked, setInStash, setQuery: c.setQuery, setSeries: c.setSeries, setBrand: c.setBrand,
    setKind: (k: PickKind) => {
      setKind(k);
      c.setBrand(null);
      setPicked(null);
    },
    clear: () => {
      c.clear();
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
