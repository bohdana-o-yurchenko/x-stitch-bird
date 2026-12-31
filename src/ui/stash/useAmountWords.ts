"use client";

import { useLocale, useTranslations } from "next-intl";
import type { Amount, AmountKind } from "@/core/stash/amount";
import { formatNumber } from "../kit";

/** An amount's words: "3 skeins", and what is loose, "+ 5.5 m". */
export function useAmountWords() {
  const t = useTranslations("stash");
  const locale = useLocale();
  return (kind: AmountKind, { whole, part }: Amount): { big: string; small: string } => {
    const n = (x: number) => formatNumber(x, locale), loose = `${n(part)}\u00a0${t(kind === "thread" ? "metreMark" : "unitWord_bead", { n: part })}`;
    if (!whole) return { big: part ? loose : "", small: "" };
    return { big: `${n(whole)}\u00a0${t(kind === "thread" ? "unitWord_skein" : kind === "bead" ? "unitWord_pack" : "unitWord_gram", { n: whole })}`, small: part ? `+ ${loose}` : "" };
  };
}
