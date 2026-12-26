"use client";

import { shortcutLabel } from "@/editor/shortcuts/keymap";
import type { ToolId } from "@/editor/store/editorStore";
import { toolById } from "@/editor/tools/registry";
import { toolsWait, toolWaits } from "@/editor/tools/waiting";
import { useCommand, useEditor, useEditorState, useKeyNames } from "../hooks/editor";
import type { IconName } from "../kit";

/** The drawing toolbar: which tool and options are on, what's possible now, and picking them. */
export function useToolBar() {
  const keys = useKeyNames(), isMac = useEditor().isMac;
  const run = useCommand();
  const tool = useEditorState((st) => st.tool);
  // a tool held down (Alt: picker, Space: move) shows as the selected one while it's held
  const shown = useEditorState((st) => st.momentaryTool ?? st.tool);
  const brush = useEditorState((st) => st.brush);
  // a special stitch is the active entry: no brush size, a turn instead (SPEC §15.58)
  const special = useEditorState((st) => st.doc.key[st.activeEntry]?.t === "special");
  const turn = useEditorState((st) => st.specialTurn);
  const noPartials = useEditorState((st) => !!st.doc.noPartials);
  const override = useEditorState((st) => st.override);
  const mirror = useEditorState((st) => st.mirror);
  const partialKind = useEditorState((st) => st.partialKind);
  const canUndo = useEditorState((st) => st.canUndo || !!st.floating);
  const canRedo = useEditorState((st) => st.canRedo);
  const usesBrush = toolById(tool).usesBrush;
  const hideShapes = useEditorState((st) => st.toolbarHide.shapes);
  // the image behind the chart is edited, or another window draws: the tools wait, really off (redesign L17)
  const wait = useEditorState(toolsWait);
  return {
    keys, tool, shown, brush, special, turn, noPartials, override, mirror, partialKind, canUndo, canRedo, usesBrush, hideShapes, wait,
    waits: (id?: ToolId) => toolWaits(wait, id),
    icon: (id: ToolId) => toolById(id).icon as IconName,
    shortcut: (command: string, args: unknown) => shortcutLabel(command, args, isMac) ?? "",
    select: (id: ToolId) => run("tool.select", id),
    // sizes and partial kinds stay in place; they are dimmed while the active tool doesn't use them, and picking
    // one switches to a tool that does
    setBrush: (n: number) => run("draw.pickBrush", n),
    setPartial: (k: string) => {
      run("draw.setPartialKind", k);
      if (tool !== "partial") run("tool.select", "partial");
    },
    turnBy: (d: -1 | 1) => run("draw.turnSpecial", d),
    undo: () => run("history.undo"),
    redo: () => run("history.redo"),
    toggleOverride: () => run("draw.toggleOverride"),
    cycleMirror: () => run("draw.cycleMirror"),
  };
}

export type ToolBarVM = ReturnType<typeof useToolBar>;
