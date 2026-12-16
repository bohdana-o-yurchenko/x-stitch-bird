"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cutChoices } from "@/core/stash/shop";
import { useOrders } from "./useOrders";

/*
 * Buying, the same everywhere (BACKLOG B61): the Shopping view of Floss, Beads and Fabrics, and the Shopping page.
 * Through `useOrders`.
 */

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
