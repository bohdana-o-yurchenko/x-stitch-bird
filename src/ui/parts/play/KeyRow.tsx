"use client";

import { KeyRow } from "../../common/KeyRow";
import { IconButton } from "../../kit";
import { keySample } from "../slotSamples";
import { definePlay, flag, number, text, width } from "./play";

export const KeyRowPlay = definePlay({
  knobs: {
    title: text("DMC 321"),
    type: text(),
    strands: text("2 нитки"),
    name: text("Red"),
    count: text("1 240"),
    unit: text("стібків"),
    parts: text(),
    nth: number(1, { max: 12 }),
    hint: text(),
    picture: flag(true),
    actions: flag(true),
    on: flag(),
    idle: flag(),
    option: flag(),
    width: width(320),
  },
  draw: ({ count, unit, parts, nth, hint, picture, actions, option, ...v }, set) => (
    <div role={option ? "listbox" : undefined} aria-label={option ? "Замінити" : undefined}>
      <KeyRow {...v} icon={picture ? keySample("#C72B3B", "sym:star") : undefined} count={count || undefined} unit={unit || undefined} parts={parts || undefined} nth={nth || undefined} hint={hint || undefined}
        optionId={option ? "pg-key" : undefined} onPick={() => set({ on: !v.on })}
        actions={actions ? <><IconButton icon="duplicate" size="sm" label="Дублювати елемент" /><IconButton icon="edit" size="sm" label="Редагувати елемент" /></> : undefined} />
    </div>
  ),
});
