"use client";

import { isEditingPhoto } from "@/core/underlay/underlay";
import type { ChartView } from "@/render/chart";
import { useCommand, useEditorState } from "../hooks/editor";

/** How the chart is drawn. */
export function useViewSwitch() {
  const run = useCommand();
  const view = useEditorState((st) => st.view);
  return { view, set: (v: ChartView) => run("view.set", v) };
}

/** Whether there's an image behind the chart, and whether it's being edited. */
export function useUnderlayEditToggle() {
  const run = useCommand();
  const has = useEditorState((st) => !!st.underlay);
  const editing = useEditorState((st) => isEditingPhoto(st.underlay));
  return { has, editing, toggle: () => run("underlay.toggleBehind") };
}

/** The zoom, and going closer, further or fitting the chart. */
export function useZoomControls() {
  const run = useCommand();
  const zoom = useEditorState((st) => st.viewport.zoom);
  return { zoom, zoomOut: () => run("view.zoomOut"), zoomIn: () => run("view.zoomIn"), fit: () => run("view.fit") };
}
