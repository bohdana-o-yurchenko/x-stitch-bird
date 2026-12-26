"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { BUILT_IN_PRESET_IDS, MAX_PRESETS, type UsesPreset } from "@/core/presets/presets";
import { cx } from "../common/widgets";
import s from "./threads.module.css";
import { Button, TextField } from "../kit";
import { NAME } from "@/core/text/limits";

/*
 * Presets for what a pattern uses (SPEC §15.64): the built-in ones (Simple, Everything), Like this pattern (when one is
 * open), then your own — each deleted with ✕, renamed with a double-click — and Save as preset, always in the same
 * place (greyed while the settings already are a preset).
 */

/** The list: a radio row each; picking one sets the form. */
export function PresetListView({ picked, mine, like, onPick, onRename, onDrop }: {
  picked: string | null;
  mine: readonly UsesPreset[];
  /** Like this pattern is offered (a pattern is open). */
  like: boolean;
  onPick: (id: string) => void;
  /** A name typed in place (not empty). */
  onRename: (id: string, name: string) => void;
  onDrop: (id: string) => void;
}) {
  const t = useTranslations("patternUses");
  const [renaming, setRenaming] = useState<string | null>(null);
  const row = (id: string, name: string, hint: string, own?: UsesPreset) => (
    <div key={id} className={cx(s.presetRow, picked === id && s.presetOn)}>
      {renaming === id && own ? (
        <NameInput initial={own.name} onDone={(name) => {
          setRenaming(null);
          if (name) onRename(id, name);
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
        <button type="button" className={s.presetDrop} aria-label={t("deletePreset", { name })} title={t("deletePreset", { name })} onClick={() => onDrop(id)}>✕</button>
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
  const [name, setName] = useState(initial);
  return (
    <TextField size="sm" className={s.presetName} autoFocus value={name} onChange={setName} placeholder={t("presetName")} aria-label={t("presetName")} maxLength={NAME}
      onFocus={(e) => e.currentTarget.select()}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onDone(name.trim() || null);
        } else if (e.key === "Escape") {
          // the dialog stays open: only the naming is dropped
          e.stopPropagation();
          onDone(null);
        }
      }}
      onBlur={() => onDone(name.trim() || null)} />
  );
}

/** Save as preset…: a name typed in place, then kept (in the account too, signed in). */
export function SavePresetView({ already, full, onSave }: {
  /** The settings already are a preset (greyed). */
  already: boolean;
  /** No room for another. */
  full: boolean;
  onSave: (name: string) => void;
}) {
  const t = useTranslations("patternUses");
  const [naming, setNaming] = useState(false);
  return (
    <div className={s.savePreset} data-testid="save-preset">
      {naming ? (
        <NameInput onDone={(name) => {
          setNaming(false);
          if (name) onSave(name);
        }} />
      ) : (
        <Button className={s.saveBtn} disabled={already || full} title={already ? t("presetMatches") : full ? t("presetsFull", { max: MAX_PRESETS }) : undefined}
          onClick={() => {
            setNaming(true);
          }}>
          {t("savePreset")}
        </Button>
      )}
    </div>
  );
}
