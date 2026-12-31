"use client";

import { useTranslations } from "next-intl";
import { FAMILIES, FAMILY_HEX, type Family } from "@/core/catalog/colourInfo";
import { cx, Icon } from "../kit";
import s from "./huePicker.module.css";

/** The light ones: their tick is dark. */
const LIGHT: ReadonlySet<Family> = new Set<Family>(["orange", "yellow", "pink", "neutral"]);

/** A hue to filter by: ten circles, the chosen one ringed and ticked; pressed again (✕ under the pointer) it clears. `size` lg: a thumb's, two rows. */
export function HuePicker({ value, onPick, size = "md", disabled }: { value: Family | null; onPick: (f: Family | null) => void; size?: "md" | "lg"; /** Until the list comes. */ disabled?: boolean }) {
  const t = useTranslations("threadsPage");
  return (
    <div className={cx(s.hues, size === "lg" && s.lg)} role="group" aria-label={t("families")}>
      {FAMILIES.map((f) => {
        const on = value === f, name = t(`family_${f}`);
        return (
          <button key={f} type="button" className={cx(s.hue, LIGHT.has(f) && s.light)} style={{ background: FAMILY_HEX[f] }} title={on ? t("clearHue", { hue: name }) : name} aria-label={name} aria-pressed={on} disabled={disabled} data-family={f} data-testid={`hue-${f}`} onClick={() => onPick(on ? null : f)}>
            {on && <><Icon name="check" size="sm" className={s.tick} /><Icon name="x" size="sm" className={s.clear} /></>}
          </button>
        );
      })}
    </div>
  );
}
