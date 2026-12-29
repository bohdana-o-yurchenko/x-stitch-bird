"use client";

import { Preview } from "../../kit";
import { NIGHT, PICTURE } from "../samples";
import { choice, definePlay, flag, text, width } from "./play";

export const PreviewPlay = definePlay({
  height: 420,
  knobs: {
    src: choice<"cross" | "night" | "none">({ cross: 1, night: 1, none: 1 }, "cross"),
    alt: text("Лелеки"),
    ratio: text("4 / 3"),
    fit: choice<"contain" | "cover">({ contain: 1, cover: 1 }, "contain"),
    grow: flag(),
    pixelated: flag(),
    loading: flag(),
    add: flag(),
    inside: text(),
    width: width(320),
  },
  draw: ({ src, ratio, add, inside, ...v }) => (
    <Preview {...v} src={src === "none" ? null : src === "night" ? NIGHT : PICTURE} ratio={ratio || undefined} add={add ? { label: "Додати фото", onClick: () => {} } : undefined}>{inside || undefined}</Preview>
  ),
});
