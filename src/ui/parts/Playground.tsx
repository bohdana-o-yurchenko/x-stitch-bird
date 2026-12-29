"use client";

import { useState } from "react";
import { Check, Field, ICONS, NumberField, Select, TextField, type IconName } from "../kit";
import { PLAYS } from "./play";
import type { Knobs, Play } from "./play/play";
import s from "./parts.module.css";

const ICON_OPTIONS = Object.keys(ICONS).map((n) => ({ value: n, label: n }));

function NumberKnob({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  // what is being typed, while it stands for the value
  const [typed, setTyped] = useState<{ text: string; n: number } | null>(null);
  return (
    <Field label={`${label} (${min}–${max})`}>
      <NumberField value={typed && typed.n === value ? typed.text : value} onChange={(text) => {
        const read = text.trim() ? Number(text.replace(",", ".")) : NaN;
        const n = Number.isFinite(read) ? Math.min(max, Math.max(min, Math.round(read / step) * step)) : value;
        setTyped({ text, n });
        onChange(Number(n.toFixed(4)));
      }} />
    </Field>
  );
}

function KnobInput({ name, knob, value, set }: { name: string; knob: Knobs[string]; value: unknown; set: (v: unknown) => void }) {
  if (knob.kind === "flag") return <Check kind="switch" checked={value as boolean} onChange={set}>{name}</Check>;
  if (knob.kind === "number") return <NumberKnob label={name} value={value as number} min={knob.min} max={knob.max} step={knob.step} onChange={set} />;
  if (knob.kind === "text") return <Field label={name}><TextField value={value as string} onChange={set} /></Field>;
  const options = knob.kind === "choice"
    ? knob.options.map((v) => ({ value: v as string, label: v === "" ? "none" : (v as string) }))
    : [...(knob.optional ? [{ value: "", label: "none" }] : []), ...ICON_OPTIONS];
  return <Field label={name}><Select options={options} value={value as string} onChange={set as (v: string) => void} /></Field>;
}

function Stage({ name, play }: { name: string; play: Play }) {
  const [values, setValues] = useState<Record<string, unknown>>(() => Object.fromEntries(Object.entries(play.knobs).map(([n, k]) => [n, k.init as IconName])));
  const set = (part: Record<string, unknown>) => setValues((v) => ({ ...v, ...part }));
  const knobs = Object.entries(play.knobs);
  // a number called `width` is the box's, not the part's
  const boxed = play.knobs.width?.kind === "number";
  const { width, ...own } = boxed ? values : { width: undefined, ...values };
  return (
    <div className={s.play} data-testid={`play-${name}`}>
      <p className={s.playTitle}>Try it</p>
      <div className={s.stage} style={{ minHeight: play.height ?? 120, contain: play.contain ? "layout" : undefined }}>
        <div style={{ width: width as number | undefined, maxWidth: "100%" }}>{play.draw(boxed ? own : values, set)}</div>
      </div>
      <div className={s.knobs}>
        {!knobs.length && <span className={s.quiet}>Nothing to set</span>}
        {knobs.map(([n, k]) => (
          <div key={n} data-testid={`knob-${n}`}>
            <KnobInput name={n} knob={k} value={values[n]} set={(v) => set({ [n]: v })} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Playground({ name }: { name: string }) {
  const play = PLAYS[name];
  return play ? <Stage name={name} play={play} /> : null;
}
