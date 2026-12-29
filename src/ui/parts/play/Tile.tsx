"use client";

import { Tile } from "../../common/Tiles";
import { MoreMenu } from "../../kit";
import { NIGHT, PICTURE } from "../samples";
import { choice, definePlay, flag, number, text, width } from "./play";

export const TilePlay = definePlay({
  height: 320,
  knobs: {
    title: text("Лелеки над озером"),
    sub: text("120 × 160, 24 кольори"),
    hint: text(),
    picture: choice<"cross" | "night" | "none" | "loading">({ cross: 1, night: 1, none: 1, loading: 1 }, "cross"),
    progress: flag(),
    share: number(40),
    action: choice<"opens" | "picks">({ opens: 1, picks: 1 }, "opens"),
    photo: flag(),
    picked: flag(),
    disabled: flag(),
    menu: flag(true),
    noDrag: flag(),
    width: width(180),
  },
  draw: ({ title, sub, hint, picture, progress, share, action, menu, ...v }, set) => (
    <Tile {...v} title={title} label={`Відкрити «${title}»`} sub={sub || undefined} hint={hint || undefined} share={progress ? share / 100 : undefined}
      src={picture === "loading" ? (undefined as unknown as null) : picture === "none" ? null : picture === "night" ? NIGHT : PICTURE}
      {...(action === "opens" ? { href: "/patterns", onOpen: (e: React.MouseEvent) => e.preventDefault() } : { onPick: () => set({ picked: !v.picked }) })}
      menu={menu ? <MoreMenu label="Дії з дизайном" of={title} items={[{ label: "Відкрити", icon: "link", onClick: () => {} }]} /> : undefined} />
  ),
});
