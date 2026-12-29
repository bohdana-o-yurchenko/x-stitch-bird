"use client";

import { DeviceRow } from "../../common/DeviceRow";
import { Button, Tag } from "../../kit";
import { choice, definePlay, flag, text, width } from "./play";

export const DeviceRowPlay = definePlay({
  knobs: {
    name: text("Mac, Safari"),
    note: text("синхронізовано сьогодні, 14:20"),
    end: choice<"none" | "tag" | "button">({ none: 1, tag: 1, button: 1 }, "button"),
    heading: flag(),
    busy: flag(),
    width: width(340),
  },
  draw: ({ name, note, end, heading, busy }) => (
    <DeviceRow name={name} note={note || undefined} heading={heading} end={end === "tag" ? <Tag tone="success">Встановлено</Tag> : end === "button" ? <Button icon="out" busy={busy}>Вийти</Button> : undefined} />
  ),
});
