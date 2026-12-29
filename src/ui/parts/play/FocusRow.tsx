"use client";

import { FocusRow } from "../../common/FocusRow";
import { LogButton } from "../../common/LogButton";
import { ProjectLine } from "../../common/ProjectLine";
import { NIGHT, PICTURE } from "../samples";
import { choice, definePlay, flag, number, text, width } from "./play";

export const FocusRowPlay = definePlay({
  knobs: {
    name: text("Лелеки над озером"),
    need: text("бракує 4"),
    rest: text("≈ 1 день"),
    share: number(95),
    picture: choice<"cross" | "night" | "none">({ cross: 1, night: 1, none: 1 }, "cross"),
    photo: flag(),
    action: flag(true),
    width: width(380),
  },
  draw: ({ name, need, rest, share, picture, photo, action }) => (
    <div onClickCapture={(e) => { if ((e.target as Element).closest("a")) e.preventDefault(); }}>
      <FocusRow href="/projects" name={name} label={`Відкрити «${name}»`} src={picture === "none" ? null : picture === "night" ? NIGHT : PICTURE} photo={photo} share={share / 100}
        line={<ProjectLine cut need={need || null} rest={[rest]} />} action={action ? <LogButton size="lg" onClick={() => {}} /> : undefined} />
    </div>
  ),
});
