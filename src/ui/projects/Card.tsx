"use client";

import { useState, type ComponentProps } from "react";
import { useTranslations } from "next-intl";
import { remembered } from "../threads/useChoice";
import { FoldCard as KitFoldCard } from "../kit";

/** A card that folds to its head by a click on its name; folded or not is kept in this browser (`fold`). */
export function FoldCard({ fold, title, ...card }: Omit<ComponentProps<typeof KitFoldCard>, "folded" | "onFold" | "foldLabel" | "foldTestId"> & { fold: string }) {
  const t = useTranslations("projectsPage");
  const key = `stitchwork.fold.${fold}`;
  const [folded, setFolded] = useState(() => remembered(key) === "1");
  const onFold = (now: boolean) => {
    setFolded(now);
    try {
      if (now) localStorage.setItem(key, "1");
      else localStorage.removeItem(key);
    } catch {}
  };
  return <KitFoldCard {...card} title={title} folded={folded} onFold={onFold} foldLabel={(f) => t(f ? "unfoldGroup" : "foldGroup", { name: title })} foldTestId={`fold-${fold}`} />;
}
