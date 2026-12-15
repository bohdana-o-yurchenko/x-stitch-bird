"use client";

import { useState } from "react";
import type { PriceLine } from "@/core/stash/prices";
import type { Project } from "@/core/projects/projects";
import { projectsStore } from "@/editor/projects";
import { useCost } from "../prices/CostLine";

export type Sums = { label: "toBuy" | "all"; lines: PriceLine[] }[];

/** What a project's facts list needs: what it costs (the sums at its prices), the prices dialog, the typed stitches saved. */
export function useProjectInfo(p: Project, sums: Sums | null | undefined) {
  const cost = useCost(p, sums ?? null);
  const [pricing, setPricing] = useState(false);
  return {
    cost,
    pricing,
    setPricing,
    /** The stitches typed (a project without a pattern): a number, or none. */
    saveStitches: (v: string) => {
      const k = Math.round(Number(v.replace(/[\s ]/g, "")));
      return projectsStore.update(p.id, { stitches: k > 0 ? k : undefined });
    },
  };
}
