"use client";

import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import type { SpecialDef } from "@/core/pattern/types";
import { BUILT_IN_SPECIALS } from "@/core/specials/specials";
import { KeyIcon } from "../../common/KeyIcon";
import { KeyOpts } from "./KeyOpts";
import { SpecialEditor } from "./SpecialEditor";
import type { SpecialPickerVM } from "./useSpecialPicker";
import s from "./keyForm.module.css";
import { Button, Icon, Notice } from "../../kit";

export function SpecialPickerView({ value, hex, refusal, onPick, onBack, name, own, drawing, setDrawing, save, sizeFixed }: SpecialPickerVM & {
  /** The stitch is on the chart: only one of its size can take its place. */
  sizeFixed: { w: number; h: number } | null;
}) {
  const t = useTranslations("specials");
  const tk = useTranslations("keyDialog");
  const tiles = (defs: readonly SpecialDef[], label: string, className = s.tiles) => (
    <KeyOpts label={label} value={value} onPick={onPick} className={className} optClass={s.tile}
      options={defs.map((d) => ({
        id: d.id,
        name: name(d),
        locked: refusal(d.id),
        data: { "data-special": d.id },
        face: (
          <>
            <KeyIcon slot={{ hex, ink: "#fff", sym: "line:solid", t: "special", st: "full", n: 2, special: d }} size={40} view="color" />
            <span>{name(d)}</span>
            <small data-testid="special-size">{d.w} × {d.h}</small>
          </>
        ),
      }))} />
  );
  return (
    <div className={s.specials} data-testid="special-picker">
      <Button size="sm" icon="back" className={s.back} testId="special-back" onClick={onBack}>{tk("otherKinds")}</Button>
      {tiles(BUILT_IN_SPECIALS, t("builtIn"))}
      <span className={s.quiet}>{t("mine")}</span>
      <div className={s.tiles}>
        {own.length > 0 && tiles(own, t("mine"), s.flat)}
        <Button variant="outline" className={s.drawTile} testId="special-draw" onClick={() => setDrawing(true)}>
          <span className={s.stack}><Icon name="plus" />{t("drawNew")}</span>
        </Button>
      </div>
      {sizeFixed && <Notice size="sm">{tk("sizeFixed", sizeFixed)}</Notice>}
      {drawing && createPortal(
        <SpecialEditor builtInName={name} onSave={save} onClose={() => setDrawing(false)} />,
        document.body,
      )}
    </div>
  );
}
