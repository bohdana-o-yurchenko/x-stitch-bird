"use client";

import { boldNumbers } from "../../common/Facts";
import { ListRow } from "../../common/ListRow";
import { ProjectLine } from "../../common/ProjectLine";
import { NIGHT, PICTURE, rowActions } from "../samples";
import { choice, definePlay, flag, number, text, width } from "./play";

export const ListRowPlay = definePlay({
  height: 160,
  knobs: {
    name: text("Лелеки над озером"),
    maker: text("VDV"),
    lacks: number(4, { max: 99 }),
    share: number(45),
    days: text("≈ 24 дні"),
    place: number(1, { max: 99 }),
    picture: choice<"cross" | "night" | "none">({ cross: 1, night: 1, none: 1 }, "cross"),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
    columns: flag(),
    grip: flag(true),
    actions: flag(true),
    photo: flag(),
    on: flag(),
    moving: flag(),
    held: flag(),
    width: width(680),
  },
  draw: ({ name, maker, lacks, share, days, place, picture, size, columns, grip, actions, photo, on, moving, held }) => {
    const need = lacks ? `бракує ${lacks}` : null, all = lacks ? null : "усе є";
    return <ListRow href="/projects" onOpen={(e) => e.preventDefault()} name={name} label={`Відкрити «${name}»`} src={picture === "none" ? null : picture === "night" ? NIGHT : PICTURE}
      photo={photo} place={place || null} line={<ProjectLine need={need} rest={[maker, all]} />} who={<ProjectLine rest={[maker]} />}
      cells={columns ? [{ of: "need", value: <ProjectLine need={need} rest={[all]} /> }, { of: "size", value: boldNumbers("Ш 120 × В 160") }] : undefined}
      share={share / 100} days={days && <ProjectLine rest={[days]} />} size={size} grip={grip ? "Перетягніть, щоб змінити, хто перший" : undefined}
      actions={actions && rowActions(name)} on={on} moving={moving} held={held} />;
  },
});
