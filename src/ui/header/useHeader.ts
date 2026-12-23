"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { savedToolbarHide } from "@/editor/toolbarPrefs";
import type { MenuItem } from "../common/widgets";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";
import { useStacked } from "./useStacked";

/** The header: whether its toolbar needs a row of its own, where the logo leads, and Transform ▾. */
export function useHeader() {
  const ed = useEditor();
  useEffect(() => ed.store.setState({ toolbarHide: savedToolbarHide() }), [ed]);
  const t = useTranslations();
  const run = useCommand();
  const bar = useRef<HTMLElement>(null);
  const stacked = useStacked(bar);
  const signedIn = useEditorState((st) => !!st.account);
  const transform: MenuItem[] = [
    ...(["flipH", "flipV", "rot90cw", "rot90ccw", "rot180"] as const).map((id) => ({ label: t(`transformMenu.${id}`), onClick: () => run("transform.apply", id) })),
    "-",
    { label: t("transformMenu.mirrorFromCentre"), onClick: () => run("transform.requestMirror") },
  ];
  return { bar, stacked, signedIn, transform, saveNow: () => ed.flush() };
}

export type HeaderVM = ReturnType<typeof useHeader>;

/** The button that folds the side panel away. */
export function usePanelToggle() {
  const t = useTranslations("header");
  const run = useCommand();
  const open = useEditorState((st) => !st.panelCollapsed);
  return { label: open ? t("hidePanel") : t("showPanel"), open, toggle: () => run("panel.toggle") };
}
