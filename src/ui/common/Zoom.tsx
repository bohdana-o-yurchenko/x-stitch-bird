"use client";

import { useTranslations } from "next-intl";
import { cx, IconButton } from "../kit";
import s from "./zoom.module.css";

/**
 * How large a picture is: smaller, how much, larger, and back to the whole. Over the chart it floats, elsewhere it stands in
 * the row above the picture. `fit`: what the last one does. `keys`: the hints name the editor's keys.
 */
export function Zoom({ percent, onOut, onIn, onFit, fit = "fit", min, max, keys, className, testId }: {
  percent: number;
  onOut: () => void;
  onIn: () => void;
  onFit: () => void;
  /** The whole of it on the screen, or as wide as its place. */
  fit?: "fit" | "width";
  /** It is the smallest, the largest. */
  min?: boolean;
  max?: boolean;
  keys?: boolean;
  className?: string;
  /** Of the percent. */
  testId?: string;
}) {
  const t = useTranslations("common.zoom");
  const hint = (word: string, key: string) => (keys ? `${word} (${key})` : word);
  return (
    <div className={cx(s.zoom, className)} role="group" aria-label={t("label")}>
      <div className={s.steps}>
        <IconButton className={s.step} size="sm" icon="minus" label={hint(t("out"), "−")} disabled={min} onClick={onOut} />
        <span className={s.percent} data-testid={testId}>{Math.round(percent)}%</span>
        <IconButton className={s.step} size="sm" icon="plus" label={hint(t("in"), "+")} disabled={max} onClick={onIn} />
      </div>
      <IconButton className={s.fit} size="sm" icon="fit" label={hint(t(fit), "0")} onClick={onFit} />
    </div>
  );
}
