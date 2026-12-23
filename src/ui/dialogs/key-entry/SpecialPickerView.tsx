"use client";

import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import type { SpecialDef } from "@/core/pattern/types";
import { BUILT_IN_SPECIALS } from "@/core/specials/specials";
import { cx } from "../../common/widgets";
import { KeyIcon } from "../../common/KeyIcon";
import { SpecialEditor } from "./SpecialEditor";
import type { SpecialPickerVM } from "./useSpecialPicker";
import s from "./keyEntry.module.css";
import { groupClass, groupOnClass } from "../../kit";

export function SpecialPickerView({ value, hex, refusal, onPick, onBack, name, own, drawing, setDrawing, save }: SpecialPickerVM) {
  const t = useTranslations("specials");
  const tile = (d: SpecialDef) => {
    const why = refusal(d.id);
    return (
      <button key={d.id} type="button" role="radio" aria-checked={d.id === value} aria-disabled={!!why || undefined} className={cx(s.specialTile, d.id === value && s.on, why && s.tileOff)}
        title={why ?? name(d)} data-special={d.id} onClick={() => !why && onPick(d.id)}>
        <KeyIcon slot={{ hex, ink: "#fff", sym: "line:solid", t: "special", st: "full", n: 2, special: d }} size={40} view="color" />
        <span>{name(d)}</span>
        <span className={s.specialDims} data-testid="special-size">{t("dims", { w: d.w, h: d.h })}</span>
      </button>
    );
  };
  return (
    <div className={cx(s.specialPickerBox, s.slideIn)} data-testid="special-picker">
      {/* the same selector as the key form's: back where it came from, and where it is — the special stitches */}
      <div className={s.pickerHead}>
        <div className={cx(groupClass({ look: "pill" }), s.twoWay)} data-testid="special-nav">
          <button type="button" data-testid="special-back" onClick={onBack}><span aria-hidden>‹</span> {t("back")}</button>
          <button type="button" className={groupOnClass} aria-current="page" tabIndex={-1}>{t("pickerTitle")}</button>
        </div>
      </div>
      <div className={s.pickerBody}>
        <div className={s.specialGrid} role="radiogroup" aria-label={t("builtIn")}>{BUILT_IN_SPECIALS.map(tile)}</div>
        <span className={s.label}>{t("mine")}</span>
        <div className={s.specialGrid} role="radiogroup" aria-label={t("mine")}>
          {own.map(tile)}
          <button type="button" className={cx(s.specialTile, s.specialMore)} data-testid="special-draw" onClick={() => setDrawing(true)}>
            <span className={s.specialPlus} aria-hidden>＋</span>
            <span>{t("drawNew")}</span>
          </button>
        </div>
      </div>
      {drawing && createPortal(
        <SpecialEditor builtInName={name} onSave={save} onClose={() => setDrawing(false)} />,
        document.body,
      )}
    </div>
  );
}
