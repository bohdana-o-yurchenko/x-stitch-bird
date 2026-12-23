"use client";

import { useTranslations } from "next-intl";
import { LINE_INKS } from "@/core/symbols/lineInks";
import s from "./keyEntry.module.css";
import { Select } from "../../kit";

/**
 * A backstitch's colour on the Symbols view and the PDF chart to print: black or one of five vibrant colours, with a
 * sample beside it (not a picker). A colour of one's own from an older file is shown as "own" until changed (SPEC §2.5).
 */
export function LineInkPicker({ value, onPick }: { value: string; onPick: (hex: string) => void }) {
  const t = useTranslations("keyDialog");
  const preset = LINE_INKS.find((c) => c.hex === value);
  return (
    <div className={s.inline} data-testid="line-ink" title={t("lineInkHint")}>
      <span className={s.label}>{t("lineInk")}</span>
      <Select label={t("lineInk")} value={preset?.id ?? "own"} onChange={(v) => { const c = LINE_INKS.find((x) => x.id === v); if (c) onPick(c.hex); }}>
        {LINE_INKS.map((c) => <option key={c.id} value={c.id}>{t(`lineInks.${c.id}`)}</option>)}
        {!preset && <option value="own">{t("lineInks.own")}</option>}
      </Select>
      <span className={s.inkWell} style={{ background: value }} data-testid="line-ink-swatch" aria-hidden="true" />
    </div>
  );
}
