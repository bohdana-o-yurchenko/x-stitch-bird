"use client";

import { useTranslations } from "next-intl";

/** Fibres the catalogue's materials name ("52% cotton, 48% modal"), said in the page's language. */
const FIBRES = ["cotton", "modal", "linen", "viscose", "polyester"] as const;

export function useMaterialLabel() {
  const t = useTranslations("fabricsPage.fibres");
  const words = new RegExp(`\\b(${FIBRES.join("|")})\\b`, "gi");
  return (material: string) => material.replace(words, (w) => t(w.toLowerCase() as (typeof FIBRES)[number]));
}
