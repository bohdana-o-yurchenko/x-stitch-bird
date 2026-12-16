"use client";

import type { KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import type { ColorEntry } from "@/core/color/colorEntry";
import { cx } from "../common/widgets";
import { Icon } from "../common/Icon";
import s from "./stashManager.module.css";

/**
 * The amount between − and +, typed into (BACKLOG B61): at rest it reads as the words ("2 мотки · 3 м"); clicked, it's
 * the field — "2 + 3м", Enter saves and goes to the next row's.
 */
export function AmountFieldView({ id, entry, words, canEdit, value, draft, bad, saved, onFocus, onBlur, onChange, onKeyDown }: {
  id: string;
  entry: ColorEntry;
  words: string;
  canEdit: boolean;
  /** What's stored, as typed ("" when nothing). */
  value: string;
  /** What's typed, while the field is in use. */
  draft: string | null;
  bad: boolean;
  saved: number;
  onFocus: (e: { currentTarget: HTMLInputElement }) => void;
  onBlur: () => void;
  onChange: (v: string) => void;
  onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => void;
}) {
  const t = useTranslations("stash");
  const label = `${entry.brand} ${entry.code}`;
  const empty = !value;
  return (
    <span className={cx(s.field, bad && s.bad)}>
      <input className={cx(s.input, empty && draft === null && s.inputEmpty)} value={draft === null ? (empty ? "" : words) : draft} disabled={!canEdit}
        inputMode="decimal" enterKeyHint="next" autoComplete="off" spellCheck={false}
        aria-label={t("fieldLabel", { code: label })} title={canEdit ? t("fieldTitle") : undefined} placeholder="—" data-amount={id} data-ref={entry.id} data-testid="row-amount"
        onFocus={onFocus}
        onBlur={onBlur}
        onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown} />
      {saved > 0 && <span key={saved} className={s.saved} aria-hidden><Icon name="check" size={12} /></span>}
    </span>
  );
}
