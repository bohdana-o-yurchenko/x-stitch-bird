"use client";

import { useTranslations } from "next-intl";
import { meterParts, type DotKind } from "@/core/stash/coverage";
import { shopCount, unitSize } from "@/core/stash/shop";
import { stockDot, type FabricStock, type Stock } from "@/core/stash/views";
import { wantUnitOf, type WantUnit } from "@/core/stash/wants";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { StockParts } from "../kit";

/* The words of the stock meter and the status dots (tables redesign); the numbers are core/stash/views. */

export interface Meter {
  /** What it is of: "Needs 20 m". */
  parts: StockParts | null;
  line1: string;
  line2: string;
  /** What each part of the bar means, said when pointed at. */
  hints?: { value?: string; coming?: string; missing?: string };
}

const SHOP = { skeins: "skein", packs: "pack", loose: "bead", grams: "grams" } as const;

/** Amounts said: in the colour's own measure, and in what a shop sells. */
export function useAmounts() {
  const t = useTranslations("stash");
  const measure = (kind: "thread" | "bead", n: number) => (kind === "thread" ? t("amount_metre", { n: Math.round(n * 10) / 10 }) : t("amount_bead", { n: Math.ceil(n) }));
  const shop = (unit: WantUnit, n: number) => t(`amount_${SHOP[unit]}`, { n });
  /** What's on its way, as ordered ("2 skeins"), else by the amount. */
  const ordered = (kind: "thread" | "bead", s: Stock) => Object.entries(s.ordered).map(([u, n]) => shop(u as WantUnit, n!)).join(" + ") || measure(kind, s.coming);
  return { measure, shop, ordered };
}

export function useColourMeter() {
  const t = useTranslations("stash");
  const say = useAmounts();
  return (kind: "thread" | "bead", s: Stock, e: ColorEntry): Meter => {
    if (!s.need) return { parts: null, line1: s.have || s.coming ? t("noNeed") : "—", line2: s.coming ? t("plusWay", { a: say.ordered(kind, s) }) : "" };
    const unit = wantUnitOf(kind, e), parts = meterParts(s), size = unitSize(unit, e);
    const inShop = (n: number) => say.shop(unit, shopCount(unit, n, e));
    const spare = () => (unit === "packs" && size && parts.spare >= size ? say.shop(unit, Math.floor(parts.spare / size)) : say.measure(kind, parts.spare));
    const way = s.coming ? t("plusWay", { a: say.ordered(kind, s) }) : "";
    const miss = parts.missing > 0 ? (unit === "skeins" || unit === "packs" ? t("missEq", { a: say.measure(kind, parts.missing), b: inShop(parts.missing) }) : t("missOne", { a: say.measure(kind, parts.missing) })) : "";
    const line2 = [way, miss || (s.coming ? "" : parts.spare > 0 ? t("coveredSpare", { a: spare() }) : t("covered"))].filter(Boolean).join(" · ");
    const need = say.measure(kind, s.need);
    const line1 = t("needsAmount", { a: kind === "thread" ? `${need} · ${inShop(s.need)}` : need });
    const hints = {
      value: miss || s.coming ? t("hintHave", { need: line1, have: say.measure(kind, parts.have) }) : `${line1} · ${line2}`,
      coming: way || undefined,
      missing: miss ? `${line1} · ${miss}` : undefined,
    };
    return { parts, line1, line2, hints };
  };
}

export function useFabricMeter() {
  const t = useTranslations("stash");
  return (s: FabricStock): Meter => {
    const pieces = (n: number) => t("badgePieces", { n });
    if (!s.need) return { parts: null, line1: s.have || s.coming ? t("noNeed") : "—", line2: s.coming ? t("plusWay", { a: pieces(s.coming) }) : "" };
    const parts = meterParts(s), one = s.needs.length === 1 ? s.needs[0]! : null;
    const line2 = [
      s.small ? t("smallHave") : "",
      s.coming ? t("plusWay", { a: pieces(s.coming) }) : "",
      parts.missing > 0 ? t("missOne", { a: pieces(parts.missing) }) : s.coming ? "" : s.spare > 0 ? t("coveredSpare", { a: pieces(s.spare) }) : t("covered"),
    ].filter(Boolean).join(" · ");
    return { parts, line1: one ? t("needsAmount", { a: t("piece", { w: Math.ceil(one.w), h: Math.ceil(one.h) }) }) : t("needsAmount", { a: pieces(s.need) }), line2 };
  };
}

/** A tile's or a row's status dot, named; none: nothing to say. */
export function useStockDot() {
  const t = useTranslations("stash");
  return (s: { have: number; coming: number; need: number }, words: string | null): { kind: DotKind; label: string } | null => {
    const kind = stockDot(s);
    return kind && { kind, label: [t(`dot_${kind}`), words].filter(Boolean).join(" · ") };
  };
}

