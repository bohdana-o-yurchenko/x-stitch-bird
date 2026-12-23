"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import type { SpecialDef } from "@/core/pattern/types";
import { BUILT_IN_SPECIALS } from "@/core/specials/specials";
import { saveOwnSpecial, specialChoices } from "@/editor/actions/specials";
import { cx } from "../../common/widgets";
import { KeyIcon } from "../../common/KeyIcon";
import { useSpecialName } from "../../common/specialName";
import { useEditor, useEditorState } from "../../hooks/editor";
import { SpecialEditor } from "./SpecialEditor";
import s from "./keyEntry.module.css";
import { groupClass, groupOnClass } from "../../kit";

/**
 * Which special stitch (SPEC §15.58, §15.65): slid in over the key form, under the same two-way selector as a special
 * stitch entry's (‹ Back · Special stitches) — every one there is, built in, then yours
 * (the pattern's and your library's), each a tile with its drawing in the chosen colour and its size, and **＋ Draw
 * your own**. A tile the entry can't become (a placed stitch keeps its size) is greyed, its hint saying why.
 */
export function SpecialPicker({ value, hex, refusal, onPick, onBack }: {
  value: string;
  hex: string;
  /** Why the entry can't become this one, or null. */
  refusal: (id: string) => string | null;
  onPick: (id: string) => void;
  onBack: () => void;
}) {
  const t = useTranslations("specials");
  const ed = useEditor();
  useEditorState((st) => st.keyRevision);
  const name = useSpecialName();
  const [drawing, setDrawing] = useState(false);
  const { own } = specialChoices(ed.doc);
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
        <SpecialEditor
          builtInName={name}
          onSave={(d) => {
            const id = saveOwnSpecial(ed, d);
            if (!id) return false;
            // drawn from here: it's the one to use
            onPick(id);
            return true;
          }}
          onClose={() => setDrawing(false)}
        />,
        document.body,
      )}
    </div>
  );
}
