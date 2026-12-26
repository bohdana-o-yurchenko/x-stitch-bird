"use client";

import { useMemo } from "react";
import { useLocale } from "next-intl";
import { formatAgo, formatDate, formatMoment, formatMoney, formatNumber, sameDay, type DateOptions, type DateStyle, type DateValue } from "../kit/format";

/** Dates and numbers in the page's language (kit/format.ts): `const f = useFormat(); f.date(day, "day"); f.number(n)`. */
export function useFormat() {
  const locale = useLocale();
  return useMemo(() => ({
    locale,
    date: (v: DateValue, style: DateStyle, o?: DateOptions) => formatDate(v, style, locale, o),
    number: (n: number, o?: Intl.NumberFormatOptions) => formatNumber(n, locale, o),
    money: (n: number, currency: string) => formatMoney(n, currency, locale),
    moment: (time: number, now = Date.now()) => formatMoment(time, now, locale),
    isToday: (time: number, now = Date.now()) => sameDay(time, now),
    ago: (time: number, now: number) => formatAgo(time, now, locale),
  }), [locale]);
}
