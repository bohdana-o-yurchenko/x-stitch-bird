"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { BeadStash, ThreadStash } from "@/core/stash/stash";
import { wantId, wantUnitOf, type WantUnit } from "@/core/stash/wants";
import { stashStore } from "@/editor/stash";
import { showToast } from "../common/PageToast";
import { forget, goTo } from "./sitting";
import { useOrders } from "./useOrders";
import { useWants } from "./useWants";
import { revealRow } from "../threads/useWindowed";

/*
 * The Stash manager (BACKLOG B61): Floss' and Beads' list as one amount field per colour, for typing a whole stash in
 * one sitting — a number and Enter, the next row. Each field is saved as typed; Ctrl+Z takes back the last one.
 */

/** What's on its way of a colour: the words for it, and Received · Cancel. */
export function useComingChip(coming: ThreadStash | BeadStash, label: string) {
  const tp = useTranslations("projectsPage");
  const orders = useOrders();
  return {
    what: Object.entries(coming.ordered ?? {}).map(([k, v]) => tp(`unit_${k}`, { n: v })).join(" + "),
    receive: () => void orders.receive([coming.id], () => tp("receivedToast", { colour: label })),
    cancel: () => void orders.cancel(coming.id, () => tp("cancelledToast", { colour: label })),
  };
}

/** Go to a code (the Stash view, by the sort): its amount focused, typed into at once. */
export function useGoTo(kind: "thread" | "bead", shown: readonly { entry: ColorEntry }[], onMissing?: (code: string) => void) {
  const t = useTranslations("stash");
  const [code, setCode] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    goTo.input = input.current;
    return () => {
      goTo.input = null;
      forget();
    };
  }, [kind]);
  const go = () => {
    const q = code.trim().toLowerCase();
    if (!q) return;
    const hit = shown.find((i) => i.entry.code.toLowerCase() === q) ?? shown.find((i) => i.entry.code.toLowerCase().startsWith(q));
    if (!hit) {
      onMissing?.(code.trim());
      showToast(t("goToNone", { code: code.trim() }));
      return;
    }
    // the list draws only what's in view: the row brought in first
    revealRow(hit.entry.id);
    const field = document.querySelector<HTMLInputElement>(`input[data-ref="${CSS.escape(hit.entry.id)}"]`);
    if (!field) return;
    field.scrollIntoView({ block: "center" });
    goTo.from = field.dataset.amount ?? null;
    field.focus();
  };
  return { code, setCode, input, go };
}

/**
 * Buying a colour, in its panel (BACKLOG B61): on the shopping list or off it, ordered; what's on its way — received
 * or cancelled.
 */
export function useBuyActions(entry: ColorEntry, kind: "thread" | "bead") {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const orders = useOrders();
  const wants = useWants();
  const items = useSyncExternalStore(stashStore.subscribe, stashStore.get, stashStore.get).items;
  const label = `${entry.brand} ${entry.code}`;
  const e = libraryColor(entry.id) ?? entry;
  const unit: WantUnit = wantUnitOf(kind, e);
  const one = unit === "loose" ? 10 : unit === "grams" ? 5 : 1;
  const listed = wants.items?.get(wantId(entry.id));
  const coming = [...(items?.values() ?? [])].find((i) => i.ref === entry.id && i.what === kind && i.ordered) as ThreadStash | BeadStash | undefined;
  return {
    unit, one, listed: !!listed, coming,
    receive: () => coming && void orders.receive([coming.id], () => tp("receivedToast", { colour: label })),
    cancel: () => coming && void orders.cancel(coming.id, () => tp("cancelledToast", { colour: label })),
    unlist: () => listed && void orders.unwant(listed.id, () => t("unlistedToast", { colour: label })),
    list: () => void orders.wantColour(entry.id, kind, unit, one, () => t("listedToast", { colour: label })),
    orderOne: () => void orders.getColour("order", entry.id, kind, { [unit]: one }, () => tp("orderedToast", { what: tp(`unit_${unit}`, { n: one }), colour: label })),
  };
}
