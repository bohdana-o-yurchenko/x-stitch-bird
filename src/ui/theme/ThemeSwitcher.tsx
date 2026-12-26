"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { COLOURS, lookColour, lookShade, SHADES, type Look } from "@/core/looks";
import { cx } from "../common/widgets";
import { chooseLook, savedLook } from "./appTheme";
import s from "./theme.module.css";

/** The two flosses that name the light and the dark: B5200 snow white, 310 black. */
const SHADE_FLOSS = { light: "B5200", dark: "310" } as const;

/**
 * Two choices inside the menu: light or dark, and a colour; changing one keeps the other. Picking keeps the menu open
 * so looks can be compared. `onChange`: after a pick (the editor repaints the canvas around its chart).
 */
export function ThemeSwitcher({ onChange }: { onChange?: () => void }) {
  const t = useTranslations("theme");
  const [current, setCurrent] = useState<Look>(savedLook);
  const shade = lookShade(current), colour = lookColour(current);
  const pick = (look: Look) => {
    chooseLook(look);
    setCurrent(look);
    onChange?.();
  };
  return (
    <div className={s.box} data-testid="theme-switcher">
      <div className={s.row} role="radiogroup" aria-label={t("shade")}>
        <span className={s.label}>{t("label")}</span>
        {SHADES.map((v) => (
          <button key={v} type="button" role="radio" aria-checked={v === shade} aria-label={t(v)} title={t(v)} data-shade={v} className={cx(s.shade, v === shade && s.on)} onClick={() => pick(`${colour}-${v}`)}>
            {SHADE_FLOSS[v]}
          </button>
        ))}
      </div>
      <div className={s.row} role="radiogroup" aria-label={t("colour")}>
        {COLOURS.map((c) => (
          // the dot shows its own look's ground and accent: `data-theme` on it
          <button key={c} type="button" role="radio" aria-checked={c === colour} aria-label={c} title={c} data-colour-id={c} className={s.pick} onClick={() => pick(`${c}-${shade}`)}>
            <i className={s.dot} data-theme={`${c}-${shade}`} />
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}
