"use client";

import { costOf, keysOf, type PriceLine } from "@/core/stash/prices";
import { usePrices } from "./usePrices";

/** What each sum costs, the prices and what they price — null while the prices (or the sums) load. */
export function useCost(sums: { label: "toBuy" | "all"; lines: PriceLine[] }[] | null) {
  const { prices } = usePrices();
  if (!prices || !sums) return null;
  const set = !!(Object.keys(prices.floss).length + Object.keys(prices.beads).length + Object.keys(prices.fabric).length);
  return { prices, set, costs: sums.map((x) => ({ ...x, cost: costOf(x.lines, prices) })), keys: keysOf(sums.flatMap((x) => x.lines)) };
}
