"use client";

import { useTranslations } from "next-intl";
import { clampSize, MAX_SIZE, MIN_SIZE } from "@/core/pattern/createPattern";
import { NAME } from "@/core/text/limits";
import { useFormat } from "../common/useFormat";
import { Modal, cx, ui } from "../common/widgets";
import { NumberField, controlClass } from "../kit";
import { PatternUsesForm } from "../threads/PatternUsesForm";
import { PresetList, SavePreset } from "../threads/Presets";
import s from "./newPattern.module.css";
import type { NewPatternVM } from "./useNewPattern";

export function NewPatternView({ o, set, mine, setMine, saved, uses, setUses, likeOffered, picked, pick, choices, locks, ct, create, signedIn, onClose }: NewPatternVM & { onClose: () => void }) {
  const fmt = useFormat();
  const t = useTranslations("dialogs");
  const tu = useTranslations("patternUses");
  const cm = (n: number) => fmt.number((n / ct) * 2.54, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <Modal title={t("newTitle")} help="start#new" wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("create"), primary: true, onClick: create }]}>
      <div className={s.layout} data-testid="new-pattern">
        <div className={s.left}>
          <label className={s.field}>
            <span className={s.label}>{t("name")}</span>
            <input className={controlClass()} maxLength={NAME} value={o.name} onChange={(e) => set({ ...o, name: e.target.value })} />
          </label>
          <div className={s.field}>
            <span className={s.label}>{t("size")}</span>
            <div className={s.sizeLine}>
              <span className={s.axis} aria-hidden>{t("w")}</span>
              <NumberField className={s.num} min={MIN_SIZE} max={MAX_SIZE} label={t("width")} value={o.w} onChange={(v) => set({ ...o, w: Number(v) })} onBlur={() => set({ ...o, w: clampSize(o.w) })} />
              <span className={s.times}>×</span>
              <span className={s.axis} aria-hidden>{t("h")}</span>
              <NumberField className={s.num} min={MIN_SIZE} max={MAX_SIZE} label={t("height")} value={o.h} onChange={(v) => set({ ...o, h: Number(v) })} onBlur={() => set({ ...o, h: clampSize(o.h) })} />
              <span className={s.unit}>{t("stitches")}</span>
            </div>
          </div>
          <p className={cx(ui.hint, s.finished)}>{t("finishedOn", { w: cm(clampSize(o.w)), h: cm(clampSize(o.h)), count: ct })} · {t("sizeRange", { min: MIN_SIZE, max: MAX_SIZE })}</p>

          <div className={s.field}>
            <span className={s.label}>{tu("presets")}</span>
            <PresetList picked={picked} mine={mine} like={likeOffered} onPick={pick} onMine={setMine} />
            <SavePreset uses={uses} mine={mine} onSaved={saved} />
            <p className={cx(ui.hint, s.later)} data-testid="new-later">{tu("changeLater")}</p>
            {/* the colour and a real fabric are chosen in the editor (SPEC §15.69): said here so it's known they exist */}
            <p className={cx(ui.hint, s.later)} data-testid="new-fabric-later">{tu.rich("fabricLater", { b: (c) => <b>{c}</b> })}</p>
          </div>
          {/* signed out, one pattern at a time: said before it replaces the open one */}
          {!signedIn && <p className={cx(ui.hint, s.foot)}>{t("newHintSignedOut")}</p>}
        </div>

        <div className={s.right} data-testid="new-uses">
          <PatternUsesForm value={uses} onChange={setUses} locks={locks} threadChoices={choices.threads} beadChoices={choices.beads} />
        </div>
      </div>
    </Modal>
  );
}
