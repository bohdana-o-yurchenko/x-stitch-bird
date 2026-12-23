"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { CHART_GROUPS, groupsIn, type ChartGroup } from "@/core/pattern/groups";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";

/** The kinds of stitches that can be shown or hidden, which are hidden, and the panel of ticks. */
export function useGroupsToggle() {
  const run = useCommand();
  const hidden = useEditorState((st) => st.hiddenGroups);
  const ed = useEditor();
  // only the kinds the design has — and any hidden one, so it can be shown again; looked at once editing pauses
  const revision = useEditorState((st) => st.settledRevision);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the doc changes in place; the settled revision says when
  const present = useMemo(() => ed.derived.of(groupsIn), [ed, revision]);
  const listed = CHART_GROUPS.filter((g) => present.includes(g) || hidden.includes(g));
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  return {
    hidden, listed, open, button, close,
    toggle: () => setOpen(!open),
    showAll: () => run("view.showAll"),
    toggleGroup: (g: ChartGroup) => run("view.toggleGroup", g),
  };
}

export type GroupsToggleVM = ReturnType<typeof useGroupsToggle>;
