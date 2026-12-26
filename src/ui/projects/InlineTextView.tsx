"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { cx } from "../common/widgets";
import { Icon } from "../common/Icon";
import { BrandField } from "../common/BrandField";
import { projectStyles as shared } from "../common/projectStyles";
import { controlClass } from "../kit";
import { NAME } from "@/core/text/limits";

/** Text shown as it is, edited where it is (a click): Enter or leaving it saves, Esc puts it back. */
export function InlineText({ value, after, label, placeholder, canEdit, required, numeric, testId, max = NAME, choices, onSave }: {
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
  /** Edited with the brand field instead: one of these or a new one ("Add manufacturer «…»"); a pick saves. */
  choices?: { list: readonly string[]; what: "brand" | "maker" };
  onSave: (v: string) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  // a pick saves and closes; the blur that may follow mustn't save again
  const closed = useRef(false);
  if (!canEdit) return value ? <span>{after ? `${value} ${after}` : value}</span> : null;
  if (editing === null)
    return (
      <button type="button" className={cx(shared.inline, !value && shared.inlineEmpty)} onClick={() => {
        closed.current = false;
        setEditing(value);
      }} title={label} aria-label={`${label}: ${value || placeholder || ""}`} data-testid={testId}>
        {value ? (after ? `${value} ${after}` : value) : placeholder}
        <Icon name="pencil" size={13} />
      </button>
    );
  const done = (save: boolean, picked?: string) => {
    if (closed.current) return;
    closed.current = true;
    const v = (picked ?? editing).trim();
    setEditing(null);
    if (save && v !== value && (v || !required)) void onSave(v);
  };
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") done(true);
    if (e.key === "Escape") done(false);
  };
  if (choices)
    return (
      <BrandField what={choices.what} brands={choices.list} className={shared.inlineInput} autoFocus maxLength={max} value={editing} label={label} placeholder={placeholder}
        testId={testId ? `${testId}-input` : undefined} onChange={setEditing} onPick={(v) => done(true, v)} onBlur={() => done(true)} onKeyDown={keys} />
    );
  return (
    <input className={cx(controlClass(), shared.inlineInput)} autoFocus maxLength={max} value={editing} aria-label={label} placeholder={placeholder} inputMode={numeric ? "numeric" : undefined} data-testid={testId ? `${testId}-input` : undefined}
      onChange={(e) => setEditing(e.target.value)} onBlur={() => done(true)} onKeyDown={keys} />
  );
}

