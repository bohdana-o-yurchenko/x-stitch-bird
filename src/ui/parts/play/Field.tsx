"use client";

import { Field, TextField } from "../../kit";
import { definePlay, flag, text, width } from "./play";

export const FieldPlay = definePlay({
  height: 160,
  knobs: {
    label: text("Назва проєкту"),
    hint: text("Стібків на дюйм"),
    error: text(),
    optional: text(),
    required: flag(),
    group: flag(),
    value: text("Лелеки над озером"),
    width: width(260),
  },
  draw: ({ label, hint, error, optional, required, group, value }, set) => (
    <Field label={label || undefined} hint={hint || undefined} error={error || null} optional={optional || undefined} required={required} group={group}>
      <TextField value={value} onChange={(next) => set({ value: next })} aria-label={group ? label : undefined} />
    </Field>
  ),
});
