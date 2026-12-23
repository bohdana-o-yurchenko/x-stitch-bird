"use client";

import { useTranslations } from "next-intl";
import { Select } from "../kit";

/** The size of a fabric piece to get: the usual cuts ("35x50"), each with its unit. */
export function CutSelect({ value, choices, onChange, testId, label, className }: {
  value: string;
  choices: readonly string[];
  onChange: (v: string) => void;
  testId: string;
  /** Else "Piece to buy". */
  label?: string;
  className?: string;
}) {
  const t = useTranslations("stash");
  return (
    <Select className={className} label={label ?? t("pieceToBuy")} value={value} onChange={onChange} testId={testId}>
      {choices.map((c) => <option key={c} value={c}>{c.replace("x", " × ")} {t("cm")}</option>)}
    </Select>
  );
}
