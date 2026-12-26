"use client";

import { useRef, useState } from "react";
import { SECTION_HEIGHT, saveHeight, savedHeight } from "@/editor/panelSections";
import { useEditor, useEditorState } from "../hooks/editor";
import type { IconName } from "../kit";

/** The sections, in the panel's (and the bar's) order: icon, title (message key). */
/** `help`: the question its "?" opens. */
const SECTIONS: { id: string; icon: IconName; title: string; group: "work" | "pattern"; help: string }[] = [
  // used while stitching
  { id: "references", icon: "image", title: "references.heading", group: "work", help: "import#underlay" },
  { id: "checks", icon: "checks", title: "checks.heading", group: "work", help: "check#chart-checks" },
  { id: "totals", icon: "totals", title: "totals.heading", group: "work", help: "check#totals" },
  // about the pattern, set now and then
  { id: "fabric", icon: "hoop", title: "fabric.fabricHeading", group: "pattern", help: "start#base" },
  { id: "grid", icon: "grid", title: "fabric.gridHeading", group: "pattern", help: "start#size" },
  { id: "materials", icon: "spool", title: "materials.heading", group: "pattern", help: "start#brands" },
  { id: "info", icon: "info", title: "side.info", group: "pattern", help: "start#pattern-info" },
  { id: "versions", icon: "history", title: "side.versions", group: "pattern", help: "fix#versions" },
];

/** What the side panel shows: the key form, or the key with the chosen sections, one unfolded, at its height. */
export function useSidePanel() {
  const ed = useEditor();
  const form = useEditorState((st) => st.keyForm);
  const shown = useEditorState((st) => st.panelSections);
  const open = useEditorState((st) => st.openSection);
  const [height, setHeight] = useState(savedHeight);
  const main = useRef<HTMLDivElement>(null);
  const sections = SECTIONS.filter((x) => shown.includes(x.id));
  const unfolded = sections.find((x) => x.id === open) ?? null;

  // the handle: drag up for a taller section, down for a longer key list; double-click puts it back
  const drag = (e: React.PointerEvent) => {
    e.preventDefault();
    const startY = e.clientY, start = height, box = main.current!.getBoundingClientRect();
    const max = Math.max(160, box.height - 240);
    let last = start;
    const move = (ev: PointerEvent) => {
      last = Math.max(120, Math.min(max, start + (startY - ev.clientY)));
      setHeight(last);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      saveHeight(last);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const reset = () => {
    setHeight(SECTION_HEIGHT);
    saveHeight(SECTION_HEIGHT);
  };

  return {
    all: SECTIONS, form, shown, sections, unfolded, height, main, drag, reset,
    unfold: (id: string | null) => ed.unfoldSection(id),
    toggle: (id: string) => ed.toggleSection(id),
  };
}

export type SidePanelVM = ReturnType<typeof useSidePanel>;
