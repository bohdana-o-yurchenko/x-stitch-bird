"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { COLOURS, lookColour, lookShade, type Look, type LookColour } from "@/core/looks";
import { Tabs } from "../kit";
import { chooseLook, savedLook } from "./appTheme";
import s from "./theme.module.css";

/**
 * Two choices: light or dark, named by their flosses (B5200 snow white, 310 black), and one of five colours by its DMC
 * number; changing one keeps the other. Picking keeps the menu open so looks can be compared. `onChange`: after a pick
 * (the editor repaints the canvas around its chart). `look`, `onPick`: shown and kept elsewhere (/dev/parts).
 */
export function ThemePick({ onChange, look, onPick, size }: { onChange?: () => void; look?: Look; onPick?: (look: Look) => void; size?: "md" | "lg" }) {
  const t = useTranslations("theme");
  const [saved, setSaved] = useState<Look>(savedLook);
  const current = look ?? saved, shade = lookShade(current), colour = lookColour(current);
  const pick = (next: Look) => {
    if (onPick) return onPick(next);
    chooseLook(next);
    setSaved(next);
    onChange?.();
  };
  return (
    <div className={s.box} data-size={size} data-testid="theme-switcher">
      <div className={s.shade}>
        <span>{t("label")}</span>
        <Tabs label={t("shade")} size={size} value={shade} onChange={(v) => pick(`${colour}-${v}`)}
          options={[{ value: "light", label: "B5200", icon: "sun", title: t("light"), name: t("light"), data: { "data-shade": "light" } }, { value: "dark", label: "310", icon: "moon", title: t("dark"), name: t("dark"), data: { "data-shade": "dark" } }]} />
      </div>
      <Tabs<LookColour> look="round" label={t("colour")} value={colour} onChange={(c) => pick(`${c}-${shade}`)}
        // the round shows its own look's ground and accent: `data-theme` on it
        options={COLOURS.map((c) => ({ value: c, name: `${c}, ${t(`name_${c}`)}`, data: { "data-colour-id": c }, picture: <span className={s.round}><i data-theme={`${c}-${shade}`} /></span>, label: c }))} />
    </div>
  );
}
