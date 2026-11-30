"use client";

import { useTranslations } from "next-intl";
import type { SpecialDef } from "@/core/pattern/types";
import { isBuiltInSpecial } from "@/core/specials/specials";

/** A special stitch's name: a built-in one's in the interface language, one's own as given. */
export function useSpecialName() {
  const t = useTranslations("specials");
  return (d: Pick<SpecialDef, "id" | "name">) => (isBuiltInSpecial(d.id) ? t(d.id) : d.name || t("own"));
}
