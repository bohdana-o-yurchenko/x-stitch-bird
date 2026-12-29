"use client";

import { Button, Tabs } from "../../kit";
import { choice, definePlay, flag, number, text, width } from "./play";

const NAMES = ["Схема", "Ключ", "Матеріали", "Друк", "Щоденник"];

export const TabsPlay = definePlay({
  knobs: {
    label: text("Що показати"),
    options: number(3, { min: 2, max: 5 }),
    value: choice<"0" | "1" | "2" | "3" | "4" | "none">({ "0": 1, "1": 1, "2": 1, "3": 1, "4": 1, none: 1 }, "0"),
    look: choice<"choice" | "page" | "round">({ choice: 1, page: 1, round: 1 }, "choice"),
    size: choice<"sm" | "md" | "lg">({ sm: 1, md: 1, lg: 1 }, "md"),
    mode: choice<"radio" | "pressed" | "tabs">({ radio: 1, pressed: 1, tabs: 1 }, "radio"),
    icons: flag(),
    words: flag(true),
    wide: flag(),
    soft: flag(),
    still: flag(),
    locked: flag(),
    disabled: flag(),
    extra: flag(),
    beside: flag(),
    width: width(460),
  },
  draw: ({ options, value, icons, words, locked, extra, beside, ...v }, set) => (
    <Tabs {...v} value={value === "none" ? null : value} onChange={(next) => set({ value: next })} beside={beside ? <Button size="sm">Додати</Button> : undefined}
      options={NAMES.slice(0, options).map((label, i) => ({ value: String(i) as typeof value, label: words ? label : undefined, title: words ? undefined : label, icon: icons || !words ? (["grid", "spool", "box", "file", "clock"] as const)[i] : undefined,
        locked: locked && i === 1 ? "Спершу додайте кольори" : undefined, extra: extra && i === 1 ? <Button size="sm" variant="bare" aria-label={`Прибрати «${label}»`}>✕</Button> : undefined }))} />
  ),
});
