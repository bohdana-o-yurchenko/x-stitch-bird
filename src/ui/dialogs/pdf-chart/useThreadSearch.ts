"use client";

import { useMemo, useState } from "react";
import { BEAD_CATALOGUES, byNumber, THREAD_CATALOGUES } from "@/core/catalog/catalog";
import { nearestFirst, topPick } from "@/core/catalog/pick";
import { makeColor, type ColorEntry } from "@/core/color/colorEntry";
import type { KeyThread } from "@/core/formats/pdfChart/key";
import { paletteId, type PaletteColour } from "@/core/formats/pdfChart/palette";
import type { CustomColor } from "@/core/pattern/types";
import { useColourCatalogue } from "../../common/useColourCatalogue";

/** The kinds of floss the other rows of the key use: brands, or the numbered organizer. */
export interface Others {
  brands: Set<"thread" | "bead">;
  organizer: Set<"thread" | "bead">;
}

export interface ThreadSearchProps {
  kinds: ("thread" | "bead")[];
  /** The colour the PDF fills the symbol's cells with. */
  near: string | null;
  taken: PaletteColour[];
  others: Others;
  onPick: (t: KeyThread) => void;
}

/** One's own colours aren't offered here: the chart's key names catalogue floss. */
const NONE: CustomColor[] = [];

/** The thread search's state (SPEC §15.52): a brand's catalogue searched, or a colour of the numbered organizer. */
export function useThreadSearch({ kinds, near, taken, others, onPick }: ThreadSearchProps) {
  const [kind, setKind] = useState(kinds[0]!);
  const [ownPick, setOwn] = useState(false);
  const organizerOnly = others.organizer.has(kind) && !others.brands.has(kind);
  const brandsOnly = others.brands.has(kind) && !others.organizer.has(kind);
  const own = ownPick || organizerOnly;
  const used = new Set(taken.filter((c) => c.kind === kind).map((c) => c.code.toLowerCase()));
  let next = 1;
  while (used.has(String(next))) next++;
  const [code, setCode] = useState(String(next));
  const [hex, setHex] = useState(near && /^#[0-9a-f]{6}$/i.test(near) ? near : "#7A9CC6");
  const catalogues = kind === "thread" ? THREAD_CATALOGUES : BEAD_CATALOGUES;
  const brands = Object.keys(catalogues);
  const [chosen, setBrand] = useState(brands[0]!);
  const brand = catalogues[chosen] ? chosen : brands[0]!;
  const { items, query, setQuery } = useColourCatalogue({ kind, own: NONE, tab: brand });
  const shown = useMemo(() => items.map((i) => i.entry).sort(byNumber), [items]);
  // the colour the PDF fills its cells with: the nearest of the brand's, as the eye sees it (CIEDE2000)
  const closest = useMemo(() => {
    if (!near) return null;
    const target = makeColor({ id: "near", kind, brand: "", code: "", name: "", hex: near, order: 0 });
    return nearestFirst(catalogues[brand]!.map((entry) => ({ entry, own: null })), target)[0]?.entry;
  }, [near, kind, catalogues, brand]);
  const pick = (e: ColorEntry) => onPick({ kind: e.kind === "bead" ? "bead" : "thread", ids: [e.id] });
  return {
    kinds, near, kind,
    /** The kind's brands, to choose from (none where the other rows use the organizer). */
    brands: organizerOnly ? [] : brands,
    brand, own, organizer: !brandsOnly,
    query, setQuery, shown, closest,
    code, setCode, hex, setHex,
    setKind: (k: "thread" | "bead") => {
      setKind(k);
      setBrand(Object.keys(k === "thread" ? THREAD_CATALOGUES : BEAD_CATALOGUES)[0]!);
      setOwn(false);
    },
    setBrand: (b: string) => {
      setBrand(b);
      setOwn(false);
    },
    showOwn: () => setOwn(true),
    pick,
    /** Enter in the search: the exact number, else the first shown. */
    pickTop: () => {
      const top = topPick(shown, query);
      if (top) pick(top);
    },
    pickOwn: () => {
      if (code.trim()) onPick({ kind, ids: [paletteId({ kind, code, hex })] });
    },
  };
}
