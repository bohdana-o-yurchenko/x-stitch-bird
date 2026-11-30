"use client";

import { useState } from "react";
import { ui } from "../common/widgets";
import s from "./side.module.css";

/**
 * A number of the pattern's (thickness, margins, ease, tails — SPEC §15.67): typed in, kept when it's in range; left
 * empty, the default comes back (null). While typing, the field shows what's typed; once left, what's kept.
 */
export function NumberSetting({ label, unit, value, step, limits, testId, onChange }: {
  label: string;
  unit: string;
  value: number;
  step: number;
  limits: readonly [number, number];
  testId?: string;
  onChange: (v: number | null) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [min, max] = limits;
  const commit = (text: string) => {
    if (text.trim() === "") return onChange(null);
    const v = Number(text);
    if (Number.isFinite(v) && v >= min && v <= max) onChange(v);
  };
  return (
    <label className={s.prow}>
      <span className={s.prowLabel}>{label}</span>
      <input className={ui.input} type="number" inputMode="decimal" min={min} max={max} step={step} data-testid={testId}
        value={draft ?? String(Math.round(value * 100) / 100)}
        onChange={(e) => {
          setDraft(e.target.value);
          commit(e.target.value);
        }}
        onBlur={() => setDraft(null)} />
      <span className={s.prowUnit}>{unit}</span>
    </label>
  );
}
