"use client";

import { useCallback, useRef } from "react";
import { useTranslations } from "next-intl";
import { HOLD_BINDINGS, shortcutLabels } from "@/editor/shortcuts/keymap";
import { TOOLS } from "@/editor/tools/registry";
import { useEditor, useEditorState } from "../hooks/editor";

type Row = { label: string; keys: string[] };

/** Rows come from the keymap, so the list can't drift from what the keys really do. */
function useGroups(): { title: string; rows: Row[] }[] {
  const t = useTranslations("shortcuts");
  const tn = useTranslations("toolNames");
  const mac = useEditor().isMac;
  const keys = (command: string, args?: unknown) => shortcutLabels(command, args, mac);
  const held = (tool: string) => HOLD_BINDINGS.filter((h) => h.tool === tool).map((h) => t("hold", { key: h.hold === "Alt" ? (mac ? "⌥" : "Alt") : t("space") }));
  const row = (label: string, k: string[]): Row => ({ label, keys: k });
  return [
    {
      title: t("tools"),
      rows: [
        ...TOOLS.map((tl) => row(tn(tl.id), [...keys("tool.select", tl.id), ...(tl.id === "partial" ? keys("draw.cyclePartialKind") : []), ...held(tl.id)])),
      ].filter((r) => r.keys.length),
    },
    {
      title: t("drawing"),
      rows: [
        row(t("override"), keys("draw.toggleOverride")),
        row(t("mirror"), keys("draw.cycleMirror")),
        row(t("pickEntry"), ["1–9"]),
        row(t("brushSize"), [mac ? "⇧1–5" : "Shift+1–5"]),
        row(t("turnSpecial"), [...keys("draw.turnSpecial", 1), ...keys("draw.turnSpecial", -1)]),
        row(t("endLine"), keys("tool.cancel")),
        row(t("ambiguous"), keys("ambiguous.toggleAtHover")),
        row(t("ambiguousNext"), keys("ambiguous.next")),
      ],
    },
    {
      title: t("edit"),
      rows: [
        row(t("undo"), keys("history.undo")),
        row(t("redo"), keys("history.redo")),
        row(t("copyCutPaste"), [...keys("clipboard.copy"), ...keys("clipboard.cut"), ...keys("clipboard.paste")]),
        row(t("selectAll"), keys("selection.all")),
        row(t("deselect"), keys("selection.none")),
        row(t("deleteSelection"), keys("selection.clear")),
        row(t("nudge"), ["← → ↑ ↓", t("shiftTen", { shift: mac ? "⇧" : "Shift" })]),
        row(t("place"), keys("floating.commit")),
      ],
    },
    {
      title: t("view"),
      rows: [
        row(t("zoom"), [...keys("view.zoomIn"), ...keys("view.zoomOut")]),
        row(t("fit"), keys("view.fit")),
        row(t("goToCell"), keys("view.goToCell")),
        row(t("highlight"), keys("view.toggleHighlight")),
        row(t("panel"), keys("panel.toggle")),
        row(t("save"), keys("file.save")),
      ],
    },
    {
      title: t("underlay"),
      rows: [
        row(t("underlayEdit"), keys("underlay.toggleBehind")),
        row(t("nudge"), ["← → ↑ ↓", t("shiftOne", { shift: mac ? "⇧" : "Shift" })]),
        row(t("underlayUndo"), keys("underlay.undo")),
        row(t("underlayRotate"), [...keys("underlay.rotate", -1), ...keys("underlay.rotate", 1)]),
      ],
    },
  ];
}

/** The shortcuts panel: what it lists, whether it's open, and the button it hangs under. */
export function useShortcutsInfo() {
  const ed = useEditor();
  const open = useEditorState((st) => st.shortcutsOpen);
  const groups = useGroups();
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => ed.store.setState({ shortcutsOpen: false }), [ed]);
  return { open, groups, button, close, toggle: () => ed.store.setState({ shortcutsOpen: !open }) };
}

export type ShortcutsInfoVM = ReturnType<typeof useShortcutsInfo>;
