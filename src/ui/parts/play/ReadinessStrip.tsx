"use client";

import { ReadinessBar, ReadinessPick, ReadinessStrip } from "../../common/ReadinessStrip";
import { choice, definePlay, number, width } from "./play";

export const ReadinessStripPlay = definePlay({
  knobs: {
    shown: choice<"strip" | "bar" | "pick">({ strip: 1, bar: 1, pick: 1 }, "strip"),
    ready: number(9),
    coming: number(1),
    short: number(2),
    filter: choice<"buy" | "all">({ buy: 1, all: 1 }, "all"),
    width: width(600),
  },
  draw: ({ shown, ready, coming, short, filter }, set) => {
    const r = { ready, coming, short, total: ready + coming + short };
    const pick = { r, filter, onFilter: (f: string) => set({ filter: f === "buy" ? "buy" : "all" }) };
    return shown === "bar" ? <ReadinessBar r={r} /> : shown === "pick" ? <ReadinessPick {...pick} /> : <ReadinessStrip {...pick} />;
  },
});
