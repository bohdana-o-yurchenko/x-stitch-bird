"use client";

import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { ColorEntry } from "@/core/color/colorEntry";
import { fabricTitle } from "@/core/fabrics/fabrics";
import { newPieceId, SCRAP_BEADS, stepsFor, stashId, type BeadStash, type FabricStash, type StashItem, type StashStep, type ThreadStash } from "@/core/stash/stash";
import { cutsFor } from "@/core/stash/shop";
import { wantUnitOf, type WantUnit } from "@/core/stash/wants";
import { fabricById, ownFabrics } from "@/editor/fabrics";
import { getColour, getFabric, receiveOrders } from "@/editor/orders";
import { snapshot } from "@/editor/projects";
import { stashStore } from "@/editor/stash";
import { useChange } from "../projects/changes";

/*
 * What is done to the stash from a row — no layout (mobile plan 3.3): a step (− / +), Bought, Ordered, Received. Each is
 * a change through `useChange` — shown at once, saved behind, a toast with Undo, "Not saved" on failure. The phone's rows
 * take these hooks; the laptop's rows have their own controls.
 */

/** A colour's step as the row shows it: which amount it counts, its size, and the number now. */
export function stepOf(item: StashItem | undefined, entry: ColorEntry, kind: "thread" | "bead"): { step: StashStep; by: number; value: number; unit: "skein" | "pack" | "bead" | "gram" } {
  const probe = item && item.what !== "fabric" ? item : ({ what: kind } as ThreadStash | BeadStash);
  const step = stepsFor(probe as StashItem, entry)[0] ?? "skein";
  if (step === "skein") return { step, by: 1, value: (item as ThreadStash | undefined)?.skeins ?? 0, unit: "skein" };
  if (step === "pack") return { step, by: 1, value: (item as BeadStash | undefined)?.packs ?? 0, unit: "pack" };
  if (step === "piece") return { step, by: 1, value: (item as BeadStash | undefined)?.loose ?? 0, unit: "bead" };
  return { step, by: 5, value: (item as BeadStash | undefined)?.grams ?? 0, unit: "gram" };
}

/** What one step is, said: the message and its number. */
export const STEP_WORDS: Record<StashStep, ["skein" | "metre" | "pack" | "bead" | "grams", number]> = {
  skein: ["skein", 1], metre: ["metre", 1], half: ["metre", 0.5], scrap: ["bead", SCRAP_BEADS], pack: ["pack", 1], piece: ["bead", 1], grams5: ["grams", 5], grams10: ["grams", 10],
};

/** − / + of a colour's stash. `d` is 1 or −1; the row's Stepper asks for ±`by`. */
export function useStashStep() {
  const t = useTranslations("stash");
  const move = useStashMove();
  return (entry: ColorEntry, kind: "thread" | "bead", item: StashItem | undefined, d: 1 | -1, k?: StashStep) => {
    const { step, what: how } = k ? { step: k, what: STEP_WORDS[k] } : (() => {
      const s = stepOf(item, entry, kind);
      return { step: s.step, what: STEP_WORDS[s.step] };
    })();
    return move(entry, kind, item, [[step, d]], d, t(`amount_${how[0]}`, { n: how[1] }));
  };
}

/** Steps of a colour's stash together, one Undo and one toast for all: `by` 1 "+3 skeins — DMC 310", −1 with a "−"; `what` is how much. */
export function useStashMove() {
  const t = useTranslations("stash");
  const run = useChange();
  return (entry: ColorEntry, kind: "thread" | "bead", item: StashItem | undefined, steps: readonly [StashStep, number][], by: 1 | -1, what: string) => {
    const id = item?.id ?? stashId(entry.id), change = "stash.step";
    const size = item?.what === "bead" && item.size ? { size: item.size } : {};
    return run(async () => {
      const undo = snapshot({ stash: [id] });
      const all = steps.map(([step, n]) => [{ what: kind, ref: entry.id, ...size }, step, n, { brand: entry.brand, ...(entry.pack !== undefined ? { pack: entry.pack } : {}) }]);
      const ok = await (all.length === 1 ? stashStore.apply(change, id, all[0]!) : stashStore.applyMany(all.map((args) => ({ id, change, args }))));
      return ok ? undo : null;
    }, () => t(by > 0 ? "addedToast" : "tookToast", { what, colour: `${entry.brand} ${entry.code}` }));
  };
}

/** Bought (into the stash) or Ordered (on its way) of a colour to buy, the amount the row shows. */
export function useGetColour() {
  const tp = useTranslations("projectsPage");
  const run = useChange();
  return (how: "buy" | "order", entry: ColorEntry, kind: "thread" | "bead", n: number) => {
    const unit: WantUnit = wantUnitOf(kind, entry);
    return run(() => getColour(how, entry.id, kind, { [unit]: n }), () => tp(how === "order" ? "orderedToast" : "boughtToast", { what: tp(`unit_${unit}`, { n }), colour: `${entry.brand} ${entry.code}` }));
  };
}

/** What was on its way of one colour or fabric came: into the stash. */
export function useReceive() {
  const tp = useTranslations("projectsPage");
  const run = useChange();
  return (ids: string[]) => {
    const ref = stashStore.get().items?.get(ids[0]!)?.ref ?? "";
    const e = libraryColor(ref), f = e ? undefined : fabricById(ref, ownFabrics.peek() ?? []);
    return run(() => receiveOrders(ids), () => tp("receivedToast", { colour: e ? `${e.brand} ${e.code}` : (f ? fabricTitle(f) : ref) }));
  };
}

/** A fabric's piece taken out of the stash, or one of a cut put in. */
export function useFabricPieceStep() {
  const t = useTranslations("stash");
  const run = useChange();
  return {
    take: (piece: FabricStash, label: string) => run(async () => {
      const undo = snapshot({ stash: [piece.id] });
      return (await stashStore.remove(piece.id)) ? undo : null;
    }, () => t("takeFrom", { code: label, what: `${piece.w}×${piece.h}` })),
    add: (ref: string, label: string, w: number, h: number) => {
      const id = newPieceId(ref);
      return run(async () => {
        const undo = snapshot({ stash: [id] });
        return (await stashStore.put({ id, what: "fabric", ref, w, h })) ? undo : null;
      }, () => t("addTo", { code: label, what: `${w}×${h}` }));
    },
  };
}

/** Ordered: a project's piece of fabric, the smallest usual cut its need fits on, as the laptop's Ordering offers. */
export function useOrderPiece() {
  const tp = useTranslations("projectsPage");
  const run = useChange();
  return (ref: string, label: string, need: { project: string; w: number; h: number }) => {
    const [w, h] = cutsFor(need.w, need.h)[0]!.split("x").map(Number) as [number, number];
    return run(() => getFabric("order", need.project, ref, w, h), () => tp("orderedToast", { what: `${w}×${h}`, colour: label }));
  };
}
