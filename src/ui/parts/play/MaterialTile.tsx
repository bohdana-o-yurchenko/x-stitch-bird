"use client";

import { MaterialTile } from "../../common/MaterialTile";
import { SpecialDiagram } from "../../common/SpecialDiagram";
import { BUILT_IN_SPECIALS } from "@/core/specials/specials";
import { choice, definePlay, flag, text, width } from "./play";

const stitch = BUILT_IN_SPECIALS[0]!;

export const MaterialTilePlay = definePlay({
  height: 220,
  knobs: {
    code: text("321"),
    title: text("Red"),
    hex: text("#C72B3B"),
    round: flag(),
    cloth: flag(),
    unknown: flag(),
    picture: flag(),
    sign: choice<"none" | "truck" | "check" | "alert" | "spool">({ none: 1, truck: 1, check: 1, alert: 1, spool: 1 }, "none"),
    signLabel: text("У запасах: 3 мотки"),
    tag: text(),
    on: flag(),
    width: width(160),
  },
  draw: ({ hex, picture, sign, signLabel, tag, title, ...v }, set) => (
    <MaterialTile {...v} title={title || undefined} hex={picture ? undefined : hex} picture={picture ? <SpecialDiagram w={stitch.w} h={stitch.h} lines={stitch.lines} /> : undefined}
      sign={sign === "none" ? null : { icon: sign, label: signLabel }} tag={tag ? { text: tag } : null} onPick={() => set({ on: !v.on })} />
  ),
});
