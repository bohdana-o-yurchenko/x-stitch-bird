"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { BUILT_IN_PRESETS, BUILT_IN_PRESET_IDS, MAX_PRESETS, sameUses, type PatternUses, type UsesPreset } from "@/core/presets/presets";
import { dropPreset, renamePreset, savePreset } from "@/editor/presetsLibrary";
import { cx, ui } from "../common/widgets";
import s from "./threads.module.css";
import { Button, controlClass } from "../kit";

/*
 * Presets for what a pattern uses (SPEC §15.64): the built-in ones (Simple, Everything), Like this pattern (when one is
 * open), then your own — each deleted with ✕, renamed with a double-click — and Save as preset, always in the same
 * place (greyed while the settings already are a preset).
 */

/** Which preset these settings are: "like" (its key kept), a built-in's or one of mine; null when none. */
export function presetOf(uses: PatternUses, mine: readonly UsesPreset[], like: boolean): string | null {
  if (like) return "like";
  return BUILT_IN_PRESET_IDS.find((id) => sameUses(BUILT_IN_PRESETS[id], uses)) ?? mine.find((p) => sameUses(p.uses, uses))?.id ?? null;
}

/** The list: a radio row each; picking one sets the form. */
export function PresetList({ picked, mine, like, onPick, onMine }: {
  picked: string | null;
  mine: readonly UsesPreset[];
  /** Like this pattern is offered (a pattern is open). */
  like: boolean;
  onPick: (id: string) => void;
  onMine: (list: UsesPreset[]) => void;
}) {
  const t = useTranslations("patternUses");
  const [renaming, setRenaming] = useState<string | null>(null);
  const row = (id: string, name: string, hint: string, own?: UsesPreset) => (
    <div key={id} className={cx(s.presetRow, picked === id && s.presetOn)}>
      {renaming === id && own ? (
        <NameInput initial={own.name} onDone={(name) => {
          setRenaming(null);
          if (name) onMine(renamePreset(id, name));
        }} />
      ) : (
        <button type="button" role="radio" aria-checked={picked === id} className={s.presetPick} data-preset={id} onClick={() => onPick(id)}
          onDoubleClick={own ? () => setRenaming(id) : undefined} title={own ? t("renameHint") : undefined}>
          <span className={s.presetDot} aria-hidden />
          <b>{name}</b>
          <small>{hint}</small>
        </button>
      )}
      {own && renaming !== id && (
        <button type="button" className={s.presetDrop} aria-label={t("deletePreset", { name })} title={t("deletePreset", { name })} onClick={() => onMine(dropPreset(id))}>✕</button>
      )}
    </div>
  );
  return (
    <div className={s.presetList} role="radiogroup" aria-label={t("presets")} data-testid="presets">
      {BUILT_IN_PRESET_IDS.map((id) => row(id, t(`preset_${id}`), t(`preset_${id}Hint`)))}
      {like && row("like", t("preset_like"), t("preset_likeHint"))}
      {mine.length > 0 && <div className={s.presetGroup}>{t("yours")}</div>}
      {mine.map((p) => row(p.id, p.name, "", p))}
    </div>
  );
}

/** A name typed in place: Enter keeps it, Escape (or an empty one) drops it. */
function NameInput({ initial = "", onDone }: { initial?: string; onDone: (name: string | null) => void }) {
  const t = useTranslations("patternUses");
  return (
    <input className={cx(controlClass(), s.presetName)} autoFocus defaultValue={initial} placeholder={t("presetName")} aria-label={t("presetName")} maxLength={60}
      onFocus={(e) => e.currentTarget.select()}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onDone(e.currentTarget.value.trim() || null);
        } else if (e.key === "Escape") {
          // the dialog stays open: only the naming is dropped
          e.stopPropagation();
          onDone(null);
        }
      }}
      onBlur={(e) => onDone(e.currentTarget.value.trim() || null)} />
  );
}

/** Save as preset…: a name typed in place, then kept (in the account too, signed in). */
export function SavePreset({ uses, mine, onSaved, confirm = false }: {
  uses: PatternUses;
  mine: readonly UsesPreset[];
  onSaved: (p: UsesPreset, list: UsesPreset[]) => void;
  /** Say it was saved (where the list isn't in view). */
  confirm?: boolean;
}) {
  const t = useTranslations("patternUses");
  const [naming, setNaming] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const full = mine.length >= MAX_PRESETS;
  const already = presetOf(uses, mine, false) !== null;
  return (
    <div className={s.savePreset} data-testid="save-preset">
      {naming ? (
        <NameInput onDone={(name) => {
          setNaming(false);
          const p = name ? savePreset(name, uses) : null;
          if (p) {
            onSaved(p, [...mine, p]);
            if (confirm) setSaved(p.name);
          }
        }} />
      ) : (
        <Button className={s.saveBtn} disabled={already || full} title={already ? t("presetMatches") : full ? t("presetsFull", { max: MAX_PRESETS }) : undefined}
          onClick={() => {
            setSaved(null);
            setNaming(true);
          }}>
          {t("savePreset")}
        </Button>
      )}
      {saved && already && <p className={cx(ui.hint, s.saveNote)} role="status">{t("presetSaved", { name: saved })}</p>}
    </div>
  );
}
