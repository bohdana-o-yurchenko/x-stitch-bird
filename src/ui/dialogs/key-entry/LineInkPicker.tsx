"use client";

import { useTranslations } from "next-intl";
import { LINE_INKS } from "@/core/symbols/lineInks";
import { KeyOpts } from "./KeyOpts";
import s from "./keyForm.module.css";
import { Choice } from "../../kit";

/**
 * A backstitch's colour on the Symbols view and the PDF chart to print: black or one of five vibrant colours (not a
 * picker). A colour of one's own from an older file is shown as "own" until changed (SPEC §2.5).
 */
export function LineInkPicker({ value, onPick }: { value: string; onPick: (hex: string) => void }) {
  const t = useTranslations("keyDialog");
  const inks = LINE_INKS.map((c) => ({ id: c.hex as string, name: t(`lineInks.${c.id}`) }));
  const all = inks.some((c) => c.id === value) ? inks : [...inks, { id: value, name: t("lineInks.own") }];
  return (
    <div title={t("lineInkHint")} data-testid="line-ink">
      <Choice group head label={t("lineInk")} className={s.set}>
        <KeyOpts label={t("lineInk")} value={value} onPick={onPick} optClass={s.ink}
          options={all.map((c) => ({ ...c, face: <span className={s.dot} style={{ background: c.id }} /> }))} />
      </Choice>
    </div>
  );
}
