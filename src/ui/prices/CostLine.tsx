"use client";

import { costOf, type PriceLine } from "@/core/stash/prices";
import type { Currency, ProjectPrices } from "@/core/projects/projectPrices";
import type { Project } from "@/core/projects/projects";

/** Until one is chosen: hryvnia, whatever the page's language. */
export const DEFAULT_CURRENCY: Currency = "UAH";

/** Any price set at all. */
const anySet = (p: ProjectPrices | undefined) => !!p && (p.fabric !== undefined || !!(Object.keys(p.floss ?? {}).length + Object.keys(p.beads ?? {}).length + Object.keys(p.own ?? {}).length + Object.keys(p.items ?? {}).length));

/** What each of a project's sums costs at its prices — null while the sums are worked out. */
export function useCost(p: Project, sums: { label: "toBuy" | "all"; lines: PriceLine[] }[] | null) {
  if (!sums) return null;
  const prices: ProjectPrices = p.prices ?? { currency: DEFAULT_CURRENCY };
  return { prices, set: anySet(p.prices), costs: sums.map((x) => ({ ...x, cost: costOf(x.lines, p.prices) })), lines: sums.flatMap((x) => x.lines) };
}
