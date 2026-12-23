"use client";

import { useTranslations } from "next-intl";
import { ui } from "../../common/widgets";
import { Radio } from "../../kit";

/** Cells printed faded: empty, or stitched as the rest. */
export function FadedStep({ count, fadedEmpty, setFadedEmpty }: { count: number; fadedEmpty: boolean; setFadedEmpty: (v: boolean) => void }) {
  const t = useTranslations("pdfChart");
  return (
    <>
      <p>{t("fadedText", { count })}</p>
      <p className={ui.hint}>{t("fadedHint")}</p>
      <Radio name="faded" checked={fadedEmpty} onChange={() => setFadedEmpty(true)}>{t("fadedEmpty")}</Radio>
      <Radio name="faded" checked={!fadedEmpty} onChange={() => setFadedEmpty(false)}>{t("fadedStitch")}</Radio>
    </>
  );
}
