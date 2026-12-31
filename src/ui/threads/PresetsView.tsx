"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { BUILT_IN_PRESET_IDS, MAX_PRESETS, type UsesPreset } from "@/core/presets/presets";
import s from "./threads.module.css";
import { Button, Check, MoreMenu, TextField } from "../kit";
import { NAME } from "@/core/text/limits";

/*
 * Presets for what a pattern uses (SPEC §15.64): the built-in ones (Simple, Everything), Like this pattern (when one is
 * open), then your own — each renamed or deleted from its ⋯ (a double-click renames too) — and Save as preset, always in the same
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
  const row = (id: string, name: string, hint?: string, own?: UsesPreset) =>
    renaming === id && own ? (
      <NameInput key={id} initial={own.name} onDone={(name) => {
        setRenaming(null);
        if (name) onRename(id, name);
      }} />
    ) : (
      <div key={id} className={s.presetRow} onDoubleClick={own ? () => setRenaming(id) : undefined}>
        <Check kind="radio" tile name="preset" testId="preset" checked={picked === id} aria-checked={picked === id} onChange={() => onPick(id)} hint={hint}
          data-preset={id} title={own ? t("renameHint") : undefined}>
          {name}
        </Check>
        {own && (
          <MoreMenu testId="preset-more" label={t("presetMore", { name })} items={[
            { label: t("rename"), testId: "preset-rename", icon: "edit", onClick: () => setRenaming(id) },
            "-",
            { label: t("deletePreset", { name }), testId: "preset-delete", icon: "trash", danger: true, onClick: () => onDrop(id) },
          ]} />
        )}
      </div>
    );
  return (
    <div className={s.presets} role="radiogroup" aria-label={t("presets")} data-testid="presets">
      {BUILT_IN_PRESET_IDS.map((id) => row(id, t(`preset_${id}`), t(`preset_${id}Hint`)))}
      {like && row("like", t("preset_like"), t("preset_likeHint"))}
      {mine.length > 0 && <p className={s.presetGroup}>{t("yours")}</p>}
      {mine.map((p) => row(p.id, p.name, undefined, p))}
    </div>
  );
}

/** A name typed in place: Enter keeps it, Escape (or an empty one) drops it. */
function NameInput({ initial = "", onDone }: { initial?: string; onDone: (name: string | null) => void }) {
  const t = useTranslations("patternUses");
  const [name, setName] = useState(initial);
  return (
    <TextField autoFocus testId="preset-name" value={name} onChange={setName} placeholder={t("presetName")} aria-label={t("presetName")} maxLength={NAME}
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
        <Button icon="plus" testId="preset-save" disabled={already || full} onClick={() => setNaming(true)}>{t("savePreset")}</Button>
      )}
      {!naming && (already || full) && <p className={s.hint}>{already ? t("presetMatches") : t("presetsFull", { max: MAX_PRESETS })}</p>}
    </div>
  );
}
