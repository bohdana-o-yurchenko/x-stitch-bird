"use client";

import { ToolBarView } from "../../header/ToolBarView";
import type { ToolBarVM } from "../../header/useToolBar";
import { SampleBoard } from "../StateBoard";

const go = () => {};
/** The tools' signs (in the editor they come from the tools' list). */
const ICONS = { autofill: "autofill", pencil: "pencil", eraser: "eraser", line: "line", rect: "rect", filledRect: "filledRect", fill: "fill", partial: "partial", picker: "picker", pan: "pan", select: "select", magicWand: "wand" } as const;

/** The editor's toolbar as its hook would give it, in one state. */
function Bar(over: Partial<ToolBarVM>) {
  const vm: ToolBarVM = {
    keys: { undo: "⌘Z", redo: "⇧⌘Z", alt: "⌥", copy: "⌘C" }, tool: "pencil", shown: "pencil", brush: 1, special: false, turn: 0, noPartials: false, override: false, mirror: "off", partialKind: "quarter",
    canUndo: true, canRedo: false, usesBrush: true, hideShapes: false, wait: null, waits: () => false, icon: (id) => ICONS[id as keyof typeof ICONS], shortcut: () => "⇧1",
    select: go, setBrush: go, setPartial: go, turnBy: go, undo: go, redo: go, toggleOverride: go, cycleMirror: go, ...over,
  };
  return <ToolBarView {...vm} />;
}

export function ToolBarExample() {
  return (
    <SampleBoard items={[
      { name: "Drawing", draw: <Bar /> },
      { name: "Brush 3, mirrored, override on", draw: <Bar brush={3} mirror="quad" override /> },
      { name: "A tool without a brush", draw: <Bar tool="select" shown="select" usesBrush={false} /> },
      { name: "Parts of a cross", draw: <Bar tool="partial" shown="partial" partialKind="threeQuarter" /> },
      { name: "A special stitch: turn it", draw: <Bar special turn={1} /> },
      { name: "Line, rectangles and fill hidden", draw: <Bar hideShapes /> },
      { name: "The picture behind is edited", draw: <Bar wait="image" waits={() => true} /> },
      { name: "Another window draws", draw: <Bar wait="window" waits={(id) => !id || !["pan", "picker", "select", "magicWand"].includes(id)} /> },
    ]} />
  );
}
