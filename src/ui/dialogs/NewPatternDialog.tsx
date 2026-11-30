"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { clampSize, MAX_SIZE, MIN_SIZE } from "@/core/pattern/createPattern";
import type { CustomColor, Pattern } from "@/core/pattern/types";
import type { NewPatternOptions } from "@/editor/actions/pattern";
import { BUILT_IN_PRESETS, isBuiltInPreset, type PatternUses, type UsesPreset } from "@/core/presets/presets";
import { lastPreset, rememberPreset, savedPresets, syncPresets } from "@/editor/presetsLibrary";
import { everySpecialId } from "@/editor/specialsLibrary";
import { Modal, cx, ui } from "../common/widgets";
import { useCommand, useEditorState } from "../hooks/editor";
import { NO_LOCKS, PatternUsesForm, brandChoices, locksOf, usesOf } from "../threads/PatternUsesForm";
import { PresetList, SavePreset, presetOf } from "../threads/Presets";
import s from "./newPattern.module.css";

const COUNTS = [11, 14, 16, 18, 20, 24, 31];

/**
 * New pattern (SPEC §9.3, §15.63, §15.64): wide, two columns. On the left the name, size and fabric (with the finished
 * size), then the presets — Simple, Everything, Like this pattern (its key and settings), your own — and Save as
 * preset. On the right, always there and always editable, what the pattern uses (PatternUsesForm), all of it in view;
 * what sits under each row of modes keeps one height, so changing it never moves the dialog. It opens on the preset
 * last used.
 */
export function NewPatternDialog({ onClose }: { onClose: () => void }) {
  const signedIn = useEditorState((st) => !!st.account);
  const run = useCommand();
  const doc = useEditorState((st) => st.doc);
  const inventory = useEditorState((st) => st.inventory);
  return <NewPatternForm doc={doc} inventory={inventory} signedIn={signedIn} onCreate={(o) => run("file.create", o)} onClose={onClose} />;
}

/** The same, on the patterns page: no pattern open, so no key of its own to start from. */
export function NewPatternForm({ doc, inventory, signedIn, onCreate, onClose }: {
  doc?: Pattern;
  inventory: readonly CustomColor[] | null;
  signedIn: boolean;
  onCreate: (o: NewPatternOptions) => void;
  onClose: () => void;
}) {
  const t = useTranslations("dialogs");
  const tu = useTranslations("patternUses");
  const tf = useTranslations("fabric");
  const [o, set] = useState({ name: "Untitled pattern", w: 80, h: 80, count: 14, keepKey: false });
  const [mine, setMine] = useState<UsesPreset[]>(savedPresets);
  const [uses, setUses] = useState<PatternUses>(() => {
    const id = lastPreset();
    return (id && isBuiltInPreset(id) ? BUILT_IN_PRESETS[id] : savedPresets().find((p) => p.id === id)?.uses) ?? BUILT_IN_PRESETS.simple;
  });
  // signed in: the account's presets, as saved on another device
  useEffect(() => {
    if (signedIn) void syncPresets().then(setMine);
  }, [signedIn]);
  const like = doc ? usesOf(doc) : null;
  const picked = presetOf(uses, mine, o.keepKey);
  const pick = (id: string) => {
    if (id === "like" && doc && like) {
      set({ ...o, keepKey: true, count: doc.count });
      return setUses(like);
    }
    set({ ...o, keepKey: false });
    setUses(isBuiltInPreset(id) ? BUILT_IN_PRESETS[id] : mine.find((p) => p.id === id)?.uses ?? uses);
  };
  const choices = brandChoices(doc ?? { customs: {} }, inventory);
  const ct = Math.floor(o.count) || 14, cm = (n: number) => ((n / ct) * 2.54).toFixed(1);
  const create = () => {
    // the next new pattern opens on it (not on Like this pattern: that's this one's)
    if (picked && picked !== "like") rememberPreset(picked);
    onCreate({
      ...o,
      materials: uses.materials,
      partials: uses.partials,
      knots: uses.knots,
      back: uses.back,
      // on: all of them — or, like this pattern, the ones it has on
      specials: uses.specials ? (o.keepKey && doc?.specialsOn ? doc.specialsOn : everySpecialId()) : null,
    });
  };
  return (
    <Modal title={t("newTitle")} help="start#new" wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("create"), primary: true, onClick: create }]}>
      <div className={s.layout} data-testid="new-pattern">
        <div className={s.left}>
          <label className={s.field}>
            <span className={s.label}>{t("name")}</span>
            <input className={ui.input} value={o.name} onChange={(e) => set({ ...o, name: e.target.value })} />
          </label>
          <div className={s.field}>
            <span className={s.label}>{t("size")}</span>
            <div className={s.sizeLine}>
              <span className={s.axis} aria-hidden>{t("w")}</span>
              <input className={cx(ui.input, s.num)} type="number" min={MIN_SIZE} max={MAX_SIZE} aria-label={t("width")} value={o.w} onChange={(e) => set({ ...o, w: Number(e.target.value) })} onBlur={() => set({ ...o, w: clampSize(o.w) })} />
              <span className={s.times}>×</span>
              <span className={s.axis} aria-hidden>{t("h")}</span>
              <input className={cx(ui.input, s.num)} type="number" min={MIN_SIZE} max={MAX_SIZE} aria-label={t("height")} value={o.h} onChange={(e) => set({ ...o, h: Number(e.target.value) })} onBlur={() => set({ ...o, h: clampSize(o.h) })} />
              <span className={s.unit}>{t("stitches")}</span>
            </div>
          </div>
          <label className={s.field}>
            <span className={s.label}>{t("fabric")}</span>
            <select className={ui.input} aria-label={t("fabric")} value={o.count} onChange={(e) => set({ ...o, count: Number(e.target.value) })}>
              {COUNTS.map((c) => <option key={c} value={c}>{tf(`ct${c}`)}</option>)}
              {/* the open pattern's fabric, when it's one no longer offered (28 / 32 ct over 2) */}
              {!COUNTS.includes(o.count) && <option value={o.count}>{tf(o.count === 14.01 ? "ct28o2" : o.count === 16.01 ? "ct32o2" : `ct${Math.floor(o.count)}`)}</option>}
            </select>
          </label>
          <p className={cx(ui.hint, s.finished)}>{t("finishedSize", { w: cm(clampSize(o.w)), h: cm(clampSize(o.h)) })} · {t("sizeRange", { min: MIN_SIZE, max: MAX_SIZE })}</p>

          <div className={s.field}>
            <span className={s.label}>{tu("presets")}</span>
            <PresetList picked={picked} mine={mine} like={!!doc} onPick={pick} onMine={setMine} />
            <SavePreset uses={uses} mine={mine} onSaved={(_p, list) => setMine(list)} />
            <p className={cx(ui.hint, s.later)} data-testid="new-later">{tu("changeLater")}</p>
          </div>
          {/* signed out, one pattern at a time: said before it replaces the open one */}
          {!signedIn && <p className={cx(ui.hint, s.foot)}>{t("newHintSignedOut")}</p>}
        </div>

        <div className={s.right} data-testid="new-uses">
          <PatternUsesForm value={uses} onChange={setUses} locks={o.keepKey && doc ? locksOf(doc) : NO_LOCKS} threadChoices={choices.threads} beadChoices={choices.beads} />
        </div>
      </div>
    </Modal>
  );
}
