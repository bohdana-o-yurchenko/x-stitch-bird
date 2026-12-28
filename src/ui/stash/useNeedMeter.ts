"use client";

import type { ColorEntry } from "@/core/color/colorEntry";
import type { Plan } from "@/core/projects/plan";
import type { StashItem } from "@/core/stash/stash";
import { colourStocks, noStock } from "@/core/stash/views";
import type { NeedMeter } from "./ColourStockView";
import { useColourMeter } from "./useStockWords";

/** What the projects in the queue need of one colour, against what there is of it: its panel's bar. */
export function useNeedMeter(kind: "thread" | "bead", entry: ColorEntry | undefined, mine: readonly StashItem[], plan: Plan | null): NeedMeter | null {
  const meter = useColourMeter();
  if (!entry || !plan) return null;
  const m = meter(kind, colourStocks(kind, plan, mine, () => entry).get(entry.id) ?? noStock(), entry);
  return m.parts ? { parts: m.parts, label: m.line1, hints: m.hints ?? {}, left: m.line1, right: m.line2 } : null;
}
