"use client";

import { Choices, type ChoiceTile } from "../../kit";
import { definePlay, flag, number, optionalIcon, some, text, width } from "./play";

export const ChoicesPlay = definePlay({
  height: 320,
  knobs: {
    label: text("Новий проєкт"),
    tiles: number(3, { min: 1, max: 3 }),
    title: text("З моїх дизайнів"),
    hint: text("Дизайн, створений тут: його кольори пораховано."),
    icon: optionalIcon("grid"),
    disabled: flag(),
    busy: flag(),
    danger: flag(),
    width: width(380),
  },
  draw: ({ label, tiles, title, hint, icon, disabled, busy, danger }) => {
    const go = () => {};
    const all: ChoiceTile[] = [
      { key: "a", title, hint: hint || undefined, icon: some(icon), disabled, busy, onClick: go },
      { key: "b", title: "З файлу дизайну", hint: ".xbird, .oxs чи .xsd", icon: "file", onClick: go },
      { key: "c", title: "Не в пташечці", hint: "Фото й муліне вручну", icon: "box", danger, onClick: go },
    ];
    return <Choices label={label} items={all.slice(0, tiles)} />;
  },
});
