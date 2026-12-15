"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { BeadStash, FabricStash, ThreadStash } from "@/core/stash/stash";
import type { FabricWant } from "@/core/stash/wants";
import { wantId, wantUnitOf } from "@/core/stash/wants";
import { formatDate } from "../kit";
import { cutChoices } from "./shopMath";
import { useOrders } from "./useOrders";
import { useWants } from "./useWants";

/*
 * Buying, the same everywhere (BACKLOG B61): the Shopping view of Floss, Beads and Fabrics, and the Shopping page.
 * What each part does — the amount to buy, Bought / Ordered, Received, Cancel — through `useOrders`.
 */

/** A colour to buy, read from the shopping list: its unit, the amount (the list's, else `need`), and what changes it. */
export function useToBuy(refId: string, kind: "thread" | "bead", need: number) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const orders = useOrders();
  const wants = useWants();
  const e = libraryColor(refId);
  const label = e ? `${e.brand} ${e.code}` : refId;
  const unit = wantUnitOf(kind, e), listed = wants.items?.get(wantId(refId));
  const n = listed && listed.what !== "fabric" ? listed.n : need;
  // the amount changed: on the list with it (quietly — the row shows it); none: off the list
  const change = (next: number) => {
    if (next > 0) void orders.wantColour(refId, kind, unit, next);
    else if (listed) void orders.unwant(listed.id, () => t("unlistedToast", { colour: label }));
  };
  const get = (how: "buy" | "order", forProject?: { id: string; short: number }) =>
    orders.getColour(how, refId, kind, { [unit]: n }, () => tp(how === "order" ? "orderedToast" : "boughtToast", { what: tp(`unit_${unit}`, { n }), colour: label }), forProject);
  return { label, unit, n, change, get };
}

/** What's on its way of a colour or a piece: how much · since when, Received, Cancel the order. */
export function useComing(item: ThreadStash | BeadStash | FabricStash, label: string, onReceived?: (ok: boolean) => void) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const locale = useLocale();
  const orders = useOrders();
  const what = item.what === "fabric" ? `${item.w} × ${item.h} ${t("cm")}` : Object.entries(item.ordered ?? {}).map(([k, v]) => tp(`unit_${k}`, { n: v })).join(" + ");
  const since = item.orderedAt ? t("since", { date: formatDate(item.orderedAt, "dayShort", locale) }) : null;
  return {
    text: [what, since].filter(Boolean).join(" · "),
    receive: () => void orders.receive([item.id], () => tp("receivedToast", { colour: label })).then((ok) => onReceived?.(ok)),
    cancel: () => void orders.cancel(item.id, () => tp("cancelledToast", { colour: label })),
  };
}

/** A fabric to order: the size chosen (the cut a project needs, else the usual ones), Ordered — or on the list. */
export function useFabricToBuy(refId: string, label: string, first: string | undefined, forProject: string | undefined) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const orders = useOrders();
  const choices = cutChoices(first);
  const [size, setSize] = useState(choices[0]!);
  const [w, h] = size.split("x").map(Number) as [number, number];
  const what = `${w} × ${h} ${t("cm")}`;
  return {
    choices, size, setSize,
    order: () => void orders.getFabric("order", forProject ?? null, refId, w, h, () => tp("orderedToast", { what, colour: label })),
    list: () => void orders.wantFabric(refId, w, h, () => t("listedToast", { colour: `${label}, ${what}` })),
  };
}

/** A piece on the list by hand: Ordered, or off the list. */
export function useFabricWanted(want: FabricWant, label: string) {
  const t = useTranslations("stash");
  const tp = useTranslations("projectsPage");
  const orders = useOrders();
  return {
    what: `${want.w} × ${want.h} ${t("cm")}`,
    order: () => void orders.getFabric("order", null, want.ref, want.w, want.h, () => tp("orderedToast", { what: `${want.w} × ${want.h} ${t("cm")}`, colour: label }), want.id),
    unlist: () => void orders.unwant(want.id, () => t("unlistedToast", { colour: label })),
  };
}

/** A colour's row in the Shopping view: its label, whether it's on the list by hand. */
export function useShopRow(refId: string) {
  const wants = useWants();
  const e = libraryColor(refId);
  return { label: e ? `${e.brand} ${e.code}` : refId, listed: !!wants.items?.has(wantId(refId)) };
}
