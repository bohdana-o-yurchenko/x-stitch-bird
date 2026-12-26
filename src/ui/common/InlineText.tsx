"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx, Icon } from "../kit";
import { BrandField } from "./BrandField";
import { NAME } from "@/core/text/limits";
import s from "./inlineText.module.css";

/** Text shown as it is, its pencil beside it, edited where it is (a click): Enter or leaving it saves, Esc puts it back. Nothing yet: "+ manufacturer". */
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
      <button type="button" className={cx(s.text, !value && s.none)} onClick={() => {
        closed.current = false;
        setEditing(value);
      }} title={label} aria-label={`${label}: ${value || placeholder || ""}`} data-testid={testId}>
        <span>{value ? (after ? `${value} ${after}` : value) : placeholder}</span>
        <Icon name="edit" size="sm" />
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
      <span className={s.brand}><BrandField what={choices.what} brands={choices.list} autoFocus maxLength={max} value={editing} label={label} placeholder={placeholder}
        testId={testId ? `${testId}-input` : undefined} onChange={setEditing} onPick={(v) => done(true, v)} onBlur={() => done(true)} onKeyDown={keys} /></span>
    );
  return (
    <input className={s.input} autoFocus maxLength={max} value={editing} aria-label={label} placeholder={placeholder} inputMode={numeric ? "numeric" : undefined} data-testid={testId ? `${testId}-input` : undefined}
      onChange={(e) => setEditing(e.target.value)} onFocus={(e) => e.target.select()} onBlur={() => done(true)} onKeyDown={keys} />
  );
}

/** A value that opens what changes it (a dialog), looking the same. */
export function InlineOpen({ onClick, title, testId, children }: { onClick: () => void; title?: string; testId?: string; children: ReactNode }) {
  return (
    <button type="button" className={cx(s.text, s.opens)} title={title} onClick={onClick} data-testid={testId}>
      <span>{children}</span>
      <Icon name="edit" size="sm" />
    </button>
  );
}
