"use client";

import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import { canTake, FABRIC_CUTS, newPieceId, SCRAP_BEADS, stepsFor, type BeadStash, type FabricStash, type ThreadStash } from "@/core/stash/stash";
import { stashStore } from "@/editor/stash";
import type { CapsuleOption } from "./StashControlsView";

/** A colour entry's − and +: the biggest amount next to the value, both ways. */
export function useStashSteps(code: string, entry: ColorEntry | undefined) {
  const t = useTranslations("stash");
  return (item: ThreadStash | BeadStash) => {
    const steps = stepsFor(item, entry);
    const option = (k: (typeof steps)[number], d: 1 | -1): CapsuleOption => {
      const what = t(`step_${k}`, { n: SCRAP_BEADS });
      return { id: k, label: what, title: t(d < 0 ? "takeFrom" : "addTo", { what, code }), disabled: d < 0 && !canTake(item, k, entry), onClick: () => void stashStore.apply("stash.step", item.id, [{ what: item.what, ref: item.ref, ...(item.what === "bead" && item.size ? { size: item.size } : {}) }, k, d, entry ? { brand: entry.brand, ...(entry.pack !== undefined ? { pack: entry.pack } : {}) } : undefined]) };
    };
    return { take: [...steps].reverse().map((k) => option(k, -1)), add: steps.map((k) => option(k, 1)) };
  };
}

/** Fabric in a list's row: − a piece there is (a free one first), + one of the usual cuts. */
export function useFabricStashSteps(refId: string, code: string, pieces: readonly FabricStash[], booked: ReadonlyMap<string, string> | undefined) {
  const t = useTranslations("stash");
  const sizes = new Map<string, FabricStash[]>();
  for (const p of pieces) sizes.set(`${p.w}×${p.h}`, [...(sizes.get(`${p.w}×${p.h}`) ?? []), p]);
  // three fit; the rest are in the fabric's panel
  const take = [...sizes].slice(0, 3).map(([size, list]): CapsuleOption => ({
    id: size, label: list.length > 1 ? `${size} (${list.length})` : size, title: t("takeFrom", { what: size, code }),
    onClick: () => stashStore.remove((list.find((p) => !booked?.has(p.id)) ?? list[0]!).id),
  }));
  const add = FABRIC_CUTS.map(([w, h]): CapsuleOption => ({ id: `${w}x${h}`, label: `${w}×${h}`, title: t("addTo", { what: `${w}×${h}`, code }), onClick: () => stashStore.put({ id: newPieceId(refId), what: "fabric", ref: refId, w, h }) }));
  return { take, add };
}
