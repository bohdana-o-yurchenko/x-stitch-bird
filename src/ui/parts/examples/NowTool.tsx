"use client";

import type { ComponentProps } from "react";
import type { PaletteSlot } from "@/core/pattern/palette";
import { defaultCanvasTheme } from "@/render/theme";
import { KeyIconView } from "../../common/KeyIcon";
import { CurrentToolView } from "../../side/CurrentToolView";
import { SampleBoard } from "../StateBoard";

const slot: PaletteSlot = { hex: "#466A8E", ink: "#fff", sym: "sym:circle", t: "thread", st: "full", n: 2 };
const none = () => {};
const pencil = { icon: "pencil", name: "Малювання", shortcut: "P", hold: false, notes: ["пензель 1×1", "заміна"], usesEntry: true, slot, entry: { title: "DMC 798", strands: "2 нитки", type: "хрестик", name: "Delft Blue Dark" }, edit: none, sign: (size: number) => <KeyIconView slot={slot} size={size} view="both" theme={defaultCanvasTheme} fabric="#F7F4EC" /> } as ComponentProps<typeof CurrentToolView>;

/** What is being drawn with, on top of the editor's side panel. */
export function NowToolExample() {
  return (
    <SampleBoard items={[
      { name: "A tool that draws with a colour", width: 336, draw: <CurrentToolView {...pencil} /> },
      { name: "Long names, everything on: only the end is cut", width: 336, draw: <CurrentToolView {...pencil} name="Особливий стібок" notes={["90°", "заміна", "дзеркало на 4 боки"]} entry={{ title: "DMC 3866 + 225", strands: "2 нитки", type: "особливий стібок", name: "Mocha Brown Ultra Very Light + Shell Pink Ultra Very Light" }} /> },
      { name: "Nothing in the key yet", width: 336, draw: <CurrentToolView {...pencil} slot={null as never} entry={null as never} edit={null as never} /> },
      { name: "A tool that needs none", width: 336, draw: <CurrentToolView {...pencil} icon="select" name="Виділення" shortcut="S" notes={[]} usesEntry={false} /> },
    ]} />
  );
}
