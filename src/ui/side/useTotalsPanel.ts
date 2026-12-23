"use client";

import { calcSettings } from "@/core/calculator/fabric";
import { useCommand, useEditorShallow, useEditorState } from "../hooks/editor";
import { useShopping, useUsage } from "./useUsage";

/** The stitches on the chart, what to buy for them, and the allowances that is counted with. */
export function useTotalsPanel() {
  const run = useCommand();
  const { totals } = useUsage();
  const { list, stale } = useShopping();
  // the ease and tails as set, at once (the list follows when editing pauses)
  const set = useEditorShallow((st) => {
    const c = calcSettings(st.doc);
    return { ease: c.ease, tails: c.tails };
  });
  // what to buy comes when the worker has counted: its rows' place is kept until then (B65)
  const entries = useEditorState((st) => st.doc.key.filter(Boolean).length);
  return {
    totals, list, stale, set, entries,
    setEase: (ease: number | null) => run("pattern.setAllowances", { ease }),
    setTails: (tails: number | null) => run("pattern.setAllowances", { tails }),
  };
}

export type TotalsPanelVM = ReturnType<typeof useTotalsPanel>;
