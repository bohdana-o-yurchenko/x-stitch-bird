"use client";

import type { PartialKindId } from "@/core/pattern/types";
import type { MirrorMode } from "@/core/transform/mirror";
import type { ToolId } from "@/editor/store/editorStore";
import { ToolBarView } from "../../header/ToolBarView";
import type { IconName } from "../../kit";
import { choice, definePlay, flag, number, width } from "./play";

const ICONS: Record<ToolId, IconName> = { autofill: "autofill", pencil: "pencil", eraser: "eraser", line: "line", rect: "rect", filledRect: "filledRect", fill: "fill", partial: "partial", picker: "picker", pan: "pan", select: "select", magicWand: "wand" };
const TOOLS = Object.fromEntries(Object.keys(ICONS).map((t) => [t, 1])) as Record<ToolId, 1>;

export const ToolBarPlay = definePlay({
  height: 160,
  knobs: {
    tool: choice<ToolId>(TOOLS, "pencil"),
    brush: number(1, { min: 1, max: 9 }),
    mirror: choice<MirrorMode>({ off: 1, vertical: 1, horizontal: 1, quad: 1 }, "off"),
    partialKind: choice<PartialKindId>({ quarter: 1, threeQuarter: 1, petite: 1 }, "quarter"),
    wait: choice<"none" | "window" | "image">({ none: 1, window: 1, image: 1 }, "none"),
    turn: number(0, { max: 3 }),
    special: flag(),
    override: flag(),
    noPartials: flag(),
    canUndo: flag(true),
    canRedo: flag(),
    usesBrush: flag(true),
    hideShapes: flag(),
    width: width(900),
  },
  draw: ({ wait, ...v }, set) => (
    <ToolBarView {...v} shown={v.tool} keys={{ undo: "⌘Z", redo: "⇧⌘Z", alt: "⌥", copy: "⌘C" }} wait={wait === "none" ? null : wait}
      waits={(id) => wait === "image" || (wait === "window" && (!id || !["pan", "picker", "select", "magicWand"].includes(id)))} icon={(id) => ICONS[id]} shortcut={() => "⇧1"}
      select={(tool) => set({ tool })} setBrush={(brush) => set({ brush })} setPartial={(partialKind) => set({ partialKind: partialKind as PartialKindId })} turnBy={(by) => set({ turn: (v.turn + by + 4) % 4 })}
      undo={() => {}} redo={() => {}} toggleOverride={() => set({ override: !v.override })} cycleMirror={() => set({ mirror: v.mirror === "off" ? "vertical" : v.mirror === "vertical" ? "horizontal" : v.mirror === "horizontal" ? "quad" : "off" })} />
  ),
});
