"use client";

import { useTranslations } from "next-intl";
import { clampSize, MAX_SIZE, MIN_SIZE } from "@/core/pattern/createPattern";
import { NAME } from "@/core/text/limits";
import { useFormat } from "../common/useFormat";
import { Modal } from "../common/widgets";
import { Field, Icon, NumberField, Notice, TextField } from "../kit";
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
    <Modal icon="plus" title={t("newTitle")} help="start#new" wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("create"), primary: true, onClick: create }]}>
      <div className={s.layout} data-testid="new-pattern">
        <div className={s.left}>
          <Field label={t("name")}>
            <TextField maxLength={NAME} value={o.name} onChange={(v) => set({ ...o, name: v })} />
          </Field>
          <Field label={t("size")} group>
            <div className={s.sizeLine}>
              <span className={s.axis} aria-hidden>{t("w")}</span>
              <NumberField className={s.num} min={MIN_SIZE} max={MAX_SIZE} label={t("width")} value={o.w} onChange={(v) => set({ ...o, w: Number(v) })} onBlur={() => set({ ...o, w: clampSize(o.w) })} />
              <span className={s.times}>×</span>
              <span className={s.axis} aria-hidden>{t("h")}</span>
              <NumberField className={s.num} min={MIN_SIZE} max={MAX_SIZE} label={t("height")} value={o.h} onChange={(v) => set({ ...o, h: Number(v) })} onBlur={() => set({ ...o, h: clampSize(o.h) })} />
              <span className={s.unit}>{t("stitches")}</span>
            </div>
          </Field>
          <p className={s.finished}>{t("finishedOn", { w: cm(clampSize(o.w)), h: cm(clampSize(o.h)), count: ct })} · {t("sizeRange", { min: MIN_SIZE, max: MAX_SIZE })}</p>

          <div className={s.sets}>
            <p className={s.heading}><Icon name="set" />{tu("presets")}</p>
            <PresetList picked={picked} mine={mine} like={likeOffered} onPick={pick} onMine={setMine} />
            <SavePreset uses={uses} mine={mine} onSaved={saved} />
            {/* the colour and a real fabric are chosen in the editor (SPEC §15.69): said here so it's known they exist */}
            <p className={s.later}>
              <span data-testid="new-later">{tu.rich("changeLater", { b: (c) => <b>{c}</b> })}</span> <span data-testid="new-fabric-later">{tu.rich("fabricLater", { b: (c) => <b>{c}</b> })}</span>
            </p>
          </div>
          {/* signed out, one pattern at a time: said before it replaces the open one */}
          {!signedIn && <Notice size="sm">{t("newHintSignedOut")}</Notice>}
        </div>

        <div className={s.right} data-testid="new-uses">
          <PatternUsesForm value={uses} onChange={setUses} locks={locks} threadChoices={choices.threads} beadChoices={choices.beads} />
        </div>
      </div>
    </Modal>
  );
}
