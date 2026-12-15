"use client";

import { useState } from "react";
import { lateOrders } from "@/core/stash/stash";
import { useOrders } from "./useOrders";
import { useStash } from "./useStash";
import { useTranslations } from "next-intl";

/** Orders on their way for over two weeks (BACKLOG B61): which, since when, All received, hidden for this visit. */
export function useLateOrders() {
  const tp = useTranslations("projectsPage");
  const { items, level } = useStash();
  const orders = useOrders();
  const [now] = useState(() => Date.now());
  const [hidden, setHidden] = useState(false);
  if (hidden || level !== "use" || !items) return null;
  const late = lateOrders(items.values(), now);
  if (!late.length) return null;
  const since = Math.min(...late.map((i) => i.orderedAt ?? now));
  return {
    n: late.length,
    /** Since when (null: no date to say). */
    since: since < now ? since : null,
    receiveAll: () => void orders.receive(late.map((i) => i.id), () => tp("receivedAllToast", { n: late.length })),
    hide: () => setHidden(true),
  };
}
