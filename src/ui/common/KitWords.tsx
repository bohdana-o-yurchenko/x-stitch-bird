"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { KitTextsContext } from "../kit";

/** The kit's own few words in the page's language: ✕ says "Close" everywhere. */
export function KitWords({ children }: { children: ReactNode }) {
  const close = useTranslations("common")("close");
  return <KitTextsContext value={{ close }}>{children}</KitTextsContext>;
}
