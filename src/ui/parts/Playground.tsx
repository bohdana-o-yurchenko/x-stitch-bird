"use client";

import { useState } from "react";
import { Check, Field, ICONS, Select, Stepper, TextField, type IconName } from "../kit";
import { PLAYS } from "./play";
import type { Knobs, Play } from "./play/play";
import s from "./parts.module.css";

const ICON_OPTIONS = Object.keys(ICONS).map((n) => ({ value: n, label: n }));

/** With − and +: a part whose number rolls is seen doing it. */
function NumberKnob({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  const set = (v: number) => onChange(Number((Math.round(v / step) * step).toFixed(4)));
  return (
    <Field label={`${label} (${min}–${max})`}>
      <Stepper label={label} labels={{ dec: `${label} −`, inc: `${label} +` }} value={value} min={min} max={max} step={step} onStep={(by) => set(value + by)} onValue={set} wide />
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
      <h3 className={s.title}>Try it <span className={`${s.quiet} ${s.onlyShows}`}>It only shows something, there is nothing in it to press{knobs.length > 0 && ": its settings change it"}</span></h3>
      <div className={s.stage} style={{ minHeight: play.height ?? 120, contain: play.contain ? "layout" : undefined }}>
        <div style={{ width: width as number | undefined, maxWidth: "100%" }}>{play.draw(boxed ? own : values, set)}</div>
      </div>
      <div className={s.knobs}>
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
