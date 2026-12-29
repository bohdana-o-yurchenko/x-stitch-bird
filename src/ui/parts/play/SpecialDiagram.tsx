"use client";

import { SpecialDiagram } from "../../common/SpecialDiagram";
import { BUILT_IN_SPECIALS } from "@/core/specials/specials";
import { choice, definePlay, flag, number, width } from "./play";

export const SpecialDiagramPlay = definePlay({
  height: 420,
  knobs: {
    stitch: choice<string>(Object.fromEntries(BUILT_IN_SPECIALS.map((d) => [d.id, 1])) as Record<string, 1>, "smyrna2"),
    size: choice<"sm" | "lg" | "xl">({ sm: 1, lg: 1, xl: 1 }, "lg"),
    lit: number(0, { max: 20 }),
    draft: flag(),
    empty: flag(),
    width: width(360),
  },
  draw: ({ stitch, size, lit, draft, empty }) => {
    const d = BUILT_IN_SPECIALS.find((x) => x.id === stitch)!;
    return <SpecialDiagram w={d.w} h={d.h} lines={empty ? [] : d.lines} size={size} lit={lit ? (i) => i === lit - 1 : undefined} draft={draft ? { x1: 0, y1: 0, x2: d.w, y2: d.h } : null} />;
  },
});
