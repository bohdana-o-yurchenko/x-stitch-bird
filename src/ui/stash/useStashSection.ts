"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import { amountParts, newPieceId, type StashItem } from "@/core/stash/stash";
import { stashOf, stashStore } from "@/editor/stash";
import { usePlan } from "../projects/useProjects";
import { useStash } from "./useStash";
import { useStashSteps } from "./useStashSteps";
import { showToast } from "../common/PageToast";
import { snapshot } from "@/editor/projects";
import { useChange } from "../projects/changes";

/** An entry taken out of the stash with no question: the toast says so, and Undo puts it back as it was. */
function useTakeOut() {
  const t = useTranslations("stash");
  const amount = useAmount();
  return (item: StashItem, what?: string) => {
    void stashStore.remove(item.id);
    showToast(t("deletedToast", { what: what ? `${what} (${amount(item)})` : amount(item) }), () => stashStore.put(item));
  };
}

/** "2 skeins · 1 m" — an entry's amount in words. */
export function useAmount() {
  const t = useTranslations("stash");
  return (item: StashItem) => (item.what === "fabric" ? t("piece", { w: item.w, h: item.h }) : amountParts(item).map(([k, n]) => t(`amount_${k}`, { n })).join(" · ") || t("none"));
}

/** How much of a colour or fabric is in the stash, short ("2 skeins · 1.5 m", "2 pieces"); null when none. */
export function useStashShort() {
  const t = useTranslations("stash");
  const amount = useAmount();
  const piecesHere = (n: number) => (n ? t("badgePieces", { n }) : null);
  return (entries: StashItem[]) => (!entries.length ? null : entries[0]!.what === "fabric" ? piecesHere(entries.filter((i) => !i.ordered).length) : entries.map(amount).join(" · "));
}

/** What "My stash" in a panel reads: the stash and its plan, what's here of one colour or fabric, whether it may be changed. */
export function useStashSection(refId: string) {
  const { items, level, failed } = useStash();
  const plan = usePlan();
  return { items, level, failed, plan, amount: useAmount(), canEdit: level === "use", mine: stashOf(items, refId), reload: stashStore.reload };
}

/** The stash's data read for a note or a "projects" list. */
export function useStashPlan() {
  const { items, level, failed } = useStash();
  return { items, level, failed, plan: usePlan(), reload: stashStore.reload };
}

/** An entry's note, saved: a toast with Undo ("Not saved" when this device couldn't). */
export function useStashNote(id: string) {
  const t = useTranslations("stash");
  const run = useChange();
  return (note: string) => void run(async () => {
    const undo = snapshot({ stash: [id] });
    return (await stashStore.apply("stash.note", id, [note])) ? undo : null;
  }, () => t(note.trim() ? "noteSaved" : "noteRemoved"));
}

/** A colour's − and + (and removing all of it when read-only). */
export function useColourSteps(entry: ColorEntry | undefined, item: Parameters<ReturnType<typeof useStashSteps>>[0]) {
  const steps = useStashSteps(entry?.code ?? "", entry);
  const takeOut = useTakeOut();
  return { ...steps(item), removeAll: () => takeOut(item, entry?.code ?? item.ref) };
}

/** Preciosa: the size being added, and what + does for it. */
export function usePreciosaSteps(entry: ColorEntry) {
  return useStashSteps(entry.code, entry);
}

/** A fabric's pieces: add one of the usual cuts or one's own size, take one away. */
export function useFabricPieces(refId: string, plan: ReturnType<typeof usePlan>) {
  const nameOf = (id: string) => plan?.projects.find((x) => x.project.id === id)?.project.name;
  // the open projects that want this fabric and have no piece of it (to buy)
  const lacking = (plan?.toBuy.fabrics ?? []).filter((x) => x.need.ref === refId).map((x) => nameOf(x.project)).filter(Boolean) as string[];
  const [own, setOwn] = useState<{ w: string; h: string } | null>(null);
  const add = (w: number, h: number) => stashStore.put({ id: newPieceId(refId), what: "fabric", ref: refId, w, h });
  const ok = !!own && Number(own.w) > 0 && Number(own.h) > 0 && Number(own.w) <= 1000 && Number(own.h) <= 1000;
  const takeOut = useTakeOut();
  const { items } = useStash();
  return { nameOf, lacking, own, setOwn, add, ok, remove: (id: string) => { const piece = items?.get(id); if (piece) takeOut(piece); } };
}
