"use client";

import { LogButton } from "../../common/LogButton";
import { ProjectLine } from "../../common/ProjectLine";
import { TopCard } from "../../common/Tiles";
import { IconButton, MoreMenu } from "../../kit";
import { NIGHT, PICTURE } from "../samples";
import { choice, definePlay, flag, number, text, width } from "./play";

export const TopCardPlay = definePlay({
  height: 420,
  knobs: {
    title: text("Лелеки над озером"),
    need: text("бракує 4"),
    done: text("3 900 з 4 100"),
    facts: flag(),
    share: number(95),
    picture: choice<"cross" | "night" | "none">({ cross: 1, night: 1, none: 1 }, "cross"),
    photo: flag(),
    corner: flag(true),
    action: flag(true),
    main: flag(true),
    menu: flag(true),
    tall: flag(),
    slim: flag(),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
    width: width(400),
  },
  draw: ({ title, need, done, facts, share, picture, corner, action, main, menu, size, ...v }) => (
    <TopCard {...v} size={size} href="/projects" onOpen={(e) => e.preventDefault()} title={title} label={`Відкрити «${title}»`} src={picture === "none" ? null : picture === "night" ? NIGHT : PICTURE}
      line={facts ? undefined : <ProjectLine cut need={need || null} rest={["≈ 1 день"]} />} facts={facts ? ["Ш 60 × В 60 стібків", "12 кольорів", "змінено вчора"] : undefined}
      share={facts ? undefined : share / 100} done={done || undefined} corner={corner ? <IconButton icon="star" variant="accent" size={size} pressed label="У фокусі" /> : undefined}
      action={action ? <LogButton main={main} size={size} onClick={() => {}} /> : undefined} menu={menu ? <MoreMenu label="Дії з проєктом" of={title} items={[{ label: "Видалити…", icon: "trash", danger: true, onClick: () => {} }]} /> : undefined} />
  ),
});
