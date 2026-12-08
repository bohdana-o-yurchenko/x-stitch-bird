"use client";

import { useState } from "react";

import s from "./side.module.css";
import { NumberField } from "../kit";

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
      <NumberField min={min} max={max} step={step} testId={testId} value={draft ?? String(Math.round(value * 100) / 100)} onChange={(v) => {
          setDraft(v);
          commit(v);
        }} onBlur={() => setDraft(null)} />
      <span className={s.prowUnit}>{unit}</span>
    </label>
  );
}
