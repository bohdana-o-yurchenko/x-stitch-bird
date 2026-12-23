"use client";

import { TotalsPanelView } from "./TotalsPanelView";
import { useTotalsPanel } from "./useTotalsPanel";

/**
 * Totals & shopping list (SPEC §15.67): the time spent and the stitches on the chart; then the ease (and, folded, the
 * tails) and what to buy — each thread with its stitches, metres and skeins, each bead with its packs.
 */
export function TotalsPanel() {
  const vm = useTotalsPanel();
  return <TotalsPanelView {...vm} />;
}
