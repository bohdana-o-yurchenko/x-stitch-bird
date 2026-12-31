"use client";

import { DayRow } from "../../projects/DayRow";
import { definePlay, flag, number, text, width } from "./play";

export const DayRowPlay = definePlay({
  knobs: {
    stitches: number(400, { max: 10000 }),
    total: number(3100, { max: 100000 }),
    done: number(76),
    size: number(4100, { max: 100000 }),
    minutes: number(45, { max: 1440 }),
    note: text("finished the wing"),
    short: flag(),
    lit: flag(),
    edit: flag(true),
    remove: flag(true),
    width: width(900),
  },
  draw: ({ stitches, total, done, size, minutes, note, edit, remove, ...v }) => (
    <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
      <DayRow {...v} d={{ entry: { id: "d", project: "p", day: "2026-12-22", stitches, minutes: minutes || undefined, note: note || undefined }, stitches, total, done: done / 100 }} total={size || null}
        onEdit={edit ? () => {} : undefined} onDelete={remove ? () => {} : undefined} />
    </ul>
  ),
});
