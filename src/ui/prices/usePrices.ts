"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import type { Currency } from "@/core/stash/prices";
import { pricesStore, type PricesState } from "@/editor/prices";
import { useRole } from "../account/useRole";
import { useSession } from "../account/useSession";

const NONE: PricesState = { prices: null, failed: false };

/** Until one is chosen: the page's language's currency. */
const currencyOf = (locale: string): Currency => (locale === "uk" ? "UAH" : "USD");

/** What one usually pays (BACKLOG B56), stitching's: read once per account. */
export function usePrices(): PricesState {
  const level = useRole("stitch");
  const { data } = useSession();
  const locale = useLocale();
  const user = level === "none" ? null : (data?.user?.id ?? null);
  useEffect(() => pricesStore.load(user, currencyOf(locale)), [user, locale]);
  const s = useSyncExternalStore(pricesStore.subscribe, pricesStore.get, () => NONE);
  return user ? s : NONE;
}

/** A sum in the prices' currency, without cents when there are none. */
export function money(n: number, currency: Currency, locale: string): string {
  return n.toLocaleString(locale, { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: Number.isInteger(n) ? 0 : 2 });
}

/** The currency's sign ("₴", "€"), or its code when it has none. */
export function currencySign(currency: Currency, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol" }).formatToParts(0).find((x) => x.type === "currency")?.value ?? currency;
}
