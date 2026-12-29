"use client";

import { useTranslations } from "next-intl";
import { ui } from "../../common/widgets";
import { Check } from "../../kit";
import s from "./pdfChart.module.css";

/** Cells printed faded: empty, or stitched as the rest. */
export function FadedStep({ count, fadedEmpty, setFadedEmpty }: { count: number; fadedEmpty: boolean; setFadedEmpty: (v: boolean) => void }) {
  const t = useTranslations("pdfChart");
  return (
    <>
      <p>{t("fadedText", { count })}</p>
      <p className={ui.hint}>{t("fadedHint")}</p>
      <div className={s.answers}>
        <Check kind="radio" tile name="faded" checked={fadedEmpty} onChange={() => setFadedEmpty(true)}>{t("fadedEmpty")}</Check>
        <Check kind="radio" tile name="faded" checked={!fadedEmpty} onChange={() => setFadedEmpty(false)}>{t("fadedStitch")}</Check>
      </div>
    </>
  );
}
