"use client";

import { PanelPart, PanelParts, SidePanel } from "../../common/SidePanel";
import { Preview } from "../../kit";
import { PICTURE } from "../samples";
import { choice, definePlay, flag, text } from "./play";

export const SidePanelPlay = definePlay({
  height: 420,
  contain: true,
  knobs: {
    label: text("Проєкт"),
    side: choice<"left" | "right">({ left: 1, right: 1 }, "left"),
    size: choice<"wide" | "slim">({ wide: 1, slim: 1 }, "wide"),
    over: flag(),
    stack: flag(),
    strip: flag(),
    row: flag(),
    open: flag(true),
    picture: flag(true),
    ground: flag(true),
    body: text("Почато на новій канві."),
    inSheet: flag(),
  },
  draw: ({ label, side, size, over, stack, strip, row, open, picture, ground, body, inSheet }) => {
    const parts = (
      <>
        {picture && <PanelPart ground={ground}><Preview src={PICTURE} ratio="4 / 3" /></PanelPart>}
        <PanelPart><p style={{ margin: 0 }}>{body}</p></PanelPart>
      </>
    );
    return inSheet ? <PanelParts>{parts}</PanelParts> : (
      <div style={{ height: 380, display: "flex", justifyContent: side === "right" ? "flex-end" : "flex-start" }}>
        <SidePanel label={label} side={side} size={size} over={over} stack={stack} strip={strip} row={row} open={open}>{parts}</SidePanel>
      </div>
    );
  },
});
