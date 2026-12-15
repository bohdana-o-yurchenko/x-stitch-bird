"use client";

import { useState } from "react";
import { cx } from "../common/widgets";
import { Icon } from "../common/Icon";
import s from "./projects.module.css";
import { controlClass } from "../kit";
import { NAME } from "@/core/text/limits";

/** Text shown as it is, edited where it is (a click): Enter or leaving it saves, Esc puts it back. */
export function InlineText({ value, after, label, placeholder, canEdit, required, numeric, testId, max = NAME, onSave }: {
  value: string;
  /** Said after the value, not edited (a unit). */
  after?: string;
  label: string;
  placeholder?: string;
  canEdit: boolean;
  required?: boolean;
  numeric?: boolean;
  testId?: string;
  /** The longest it may be (B68 §12). */
  max?: number;
  onSave: (v: string) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  if (!canEdit) return value ? <span>{after ? `${value} ${after}` : value}</span> : null;
  if (editing === null)
    return (
      <button type="button" className={cx(s.inline, !value && s.inlineEmpty)} onClick={() => setEditing(value)} title={label} aria-label={`${label}: ${value || placeholder || ""}`} data-testid={testId}>
        {value ? (after ? `${value} ${after}` : value) : placeholder}
        <Icon name="pencil" size={13} />
      </button>
    );
  const done = (save: boolean) => {
    const v = editing.trim();
    setEditing(null);
    if (save && v !== value && (v || !required)) void onSave(v);
  };
  return (
    <input className={cx(controlClass(), s.inlineInput)} autoFocus maxLength={max} value={editing} aria-label={label} placeholder={placeholder} inputMode={numeric ? "numeric" : undefined} data-testid={testId ? `${testId}-input` : undefined}
      onChange={(e) => setEditing(e.target.value)} onBlur={() => done(true)} onKeyDown={(e) => {
        if (e.key === "Enter") done(true);
        if (e.key === "Escape") done(false);
      }} />
  );
}

