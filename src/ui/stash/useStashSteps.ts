"use client";

import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import { canTake, SCRAP_BEADS, stepsFor, type BeadStash, type ThreadStash } from "@/core/stash/stash";
import { stashStore } from "@/editor/stash";

export interface StepChoice {
  id: string;
  label: string;
  /** Said whole: "Take from 310: 1 m". */
  title: string;
  disabled?: boolean;
  onClick: () => void;
}

/** A colour entry's − and +: the biggest amount next to the value, both ways. */
export function useStashSteps(code: string, entry: ColorEntry | undefined) {
  const t = useTranslations("stash");
  return (item: ThreadStash | BeadStash) => {
    const steps = stepsFor(item, entry);
    const option = (k: (typeof steps)[number], d: 1 | -1): StepChoice => {
      const what = t(`step_${k}`, { n: SCRAP_BEADS });
      return { id: k, label: what, title: t(d < 0 ? "takeFrom" : "addTo", { what, code }), disabled: d < 0 && !canTake(item, k, entry), onClick: () => void stashStore.apply("stash.step", item.id, [{ what: item.what, ref: item.ref, ...(item.what === "bead" && item.size ? { size: item.size } : {}) }, k, d, entry ? { brand: entry.brand, ...(entry.pack !== undefined ? { pack: entry.pack } : {}) } : undefined]) };
    };
    return { take: [...steps].reverse().map((k) => option(k, -1)), add: steps.map((k) => option(k, 1)) };
  };
}
