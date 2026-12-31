"use client";

import { Tile, Tiles } from "../../common/Tiles";
import { MoreMenu } from "../../kit";
import { NIGHT, PICTURE } from "../samples";
import { choice, definePlay, flag, number, some, text, width } from "./play";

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
    besideGraph: flag(),
    mark: choice<"--series-1" | "--series-4" | "--series-other">({ "--series-1": 1, "--series-4": 1, "--series-other": 1 }, "--series-4"),
    square: flag(true),
    stitched: number(62),
    pointed: choice<"none" | "ring" | "pale">({ none: 1, ring: 1, pale: 1 }, "none"),
    width: width(180),
  },
  draw: ({ title, sub, hint, picture, progress, share, action, menu, besideGraph, mark, square, stitched, pointed, ...v }, set) => {
    const tile = <Tile {...v} title={title} label={`Відкрити «${title}»`} sub={sub || undefined} hint={hint || undefined} share={progress ? share / 100 : undefined}
      src={picture === "loading" ? (undefined as unknown as null) : picture === "none" ? null : picture === "night" ? NIGHT : PICTURE}
      {...(action === "opens" ? { href: "/patterns", onOpen: (e: React.MouseEvent) => e.preventDefault() } : { onPick: () => set({ picked: !v.picked }) })}
      menu={menu ? <MoreMenu label="Дії з дизайном" of={title} items={[{ label: "Відкрити", icon: "link", onClick: () => {} }]} /> : undefined}
      {...(besideGraph ? { mark: `var(${mark})`, square, stitched: stitched / 100, pointed: some(pointed) } : {})} />;
    return besideGraph ? <Tiles close>{tile}</Tiles> : tile;
  },
});
