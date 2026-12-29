"use client";

import { NumberField, SearchField, TextArea, TextField, type ControlSize } from "../../kit";
import { choice, definePlay, flag, text, width } from "./play";

// `error` isn't given to the search box: it takes none (it would reach the <input>)
export const TextFieldPlay = definePlay({
  knobs: {
    kind: choice<"text" | "search" | "number" | "area">({ text: 1, search: 1, number: 1, area: 1 }, "text"),
    value: text("Лелеки"),
    placeholder: text("Назва"),
    label: text("Пошук муліне"),
    unit: text("ct"),
    size: choice<ControlSize>({ sm: 1, md: 1, lg: 1 }, "md"),
    error: flag(),
    disabled: flag(),
    width: width(220),
  },
  draw: ({ kind, value, placeholder, label, unit, error, ...v }, set) => {
    const all = { ...v, value, onChange: (next: string) => set({ value: next }) };
    return (
      <div style={{ display: "grid" }}>
        {kind === "text" && <TextField {...all} error={error} placeholder={placeholder} aria-label={label} />}
        {kind === "search" && <SearchField {...all} label={label} clearLabel="Очистити" />}
        {kind === "number" && <NumberField {...all} error={error} label={label} unit={unit || undefined} />}
        {kind === "area" && <TextArea {...all} error={error} placeholder={placeholder} aria-label={label} />}
      </div>
    );
  },
});
