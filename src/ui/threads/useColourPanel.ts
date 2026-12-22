"use client";

import { useEffect, useRef, useState } from "react";
import { type ColorEntry } from "@/core/color/colorEntry";
import { useWide } from "./useWide";
import { remembered } from "../hooks/useChoice";
import { local } from "@/core/storageKey";

import type { InventoryList } from "./useInventoryList";

/**
 * The colour looked at in Floss and Beads (its panel): the one picked (kept in this browser), its brand's colours, the
 * patterns that use colours (read once, the first time the panel shows), the sheet on a narrow screen.
 */
export function useColourPanel(kind: "thread" | "bead", list: InventoryList) {
  const { lib, items, shown, threads, inPatterns, setUses, uses } = list;
  /** "Used in your patterns" asked for once per visit (kept for the tab, so shown at once next time). */
  const asked = useRef(false);
  const [picked, setPicked] = useState<string | null>(() => remembered(`${kind}sPicked`));
  // the panel shows the colour looked at last (kept in this browser), else the list's first
  const pickedItem = (picked ? items.find((i) => i.entry.id === picked) : undefined) ?? shown[0] ?? null;
  const pool = pickedItem ? items.filter((i) => i.entry.brand === pickedItem.entry.brand).map((i) => i.entry) : [];
  const wide = useWide();
  // a project's pattern, for its picture: from what's known of my patterns (which use which colour)
  const patternOf = (id: string) => {
    for (const list of uses?.values() ?? []) for (const p of list) if (p.id === id) return p;
    return undefined;
  };
  const [sheetOpen, setSheetOpen] = useState(false);
  const panelShown = !!pickedItem && (wide || sheetOpen);
  // which patterns use what: read once, the first time the panel shows
  useEffect(() => {
    if ((panelShown || inPatterns) && threads && !asked.current) {
      asked.current = true;
      void lib.colourUses().then(setUses);
    }
  }, [panelShown, inPatterns, threads, lib, setUses]);
  const show = (e: ColorEntry) => {
    setPicked(e.id);
    setSheetOpen(true);
    try {
      local.set(`${kind}sPicked`, e.id);
    } catch {}
  };

  return { picked, setPicked, sheetOpen, setSheetOpen, wide, pickedItem, pool, patternOf, panelShown, show };
}

export type ColourPanelState = ReturnType<typeof useColourPanel>;
