"use client";

import { useLocale, useTranslations } from "next-intl";
import { setToolbarHide } from "@/editor/toolbarPrefs";
import type { MenuItem } from "../kit";
import { APP_VERSION } from "../dialogs/ChangelogDialog";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";
import { useOpenPages } from "../nav/useOpenPages";
import { menuLinks } from "./menuLinks";
import { useReveal } from "./usePatternMenu";

/** ☰ — what isn't needed while stitching: help, language, theme, support, privacy. */
export function useAppMenu() {
  const t = useTranslations("fileMenu");
  const run = useCommand();
  const ed = useEditor();
  const go = (command: string, args?: unknown) => () => void run(command, args);
  const own = useReveal("app"), pages = useReveal("pages");
  const locale = useLocale();
  const signedIn = useEditorState((st) => !!st.account);
  const h = useTranslations("help");
  const tp = useTranslations("tips");
  const reveal = own ?? (signedIn ? null : pages);
  const openPages = useOpenPages(signedIn, () => ed.flush());
  const open = (path: string) => void window.open(`/${locale}${path}`, "_blank", "noopener");
  /** Before the menu's own rows (language, theme, toolbar). */
  const items: MenuItem[] = [
    ...openPages,
    // the help opens beside the editor, so the work stays as it is
    { id: "help", icon: "help", label: h("menu"), onClick: () => open("/help") },
    { id: "tip", icon: "bulb", label: tp("menu"), onClick: () => ed.store.setState({ tipCard: "menu" }) },
    { icon: "book", label: t("guide"), onClick: go("help.guide") },
    { id: "changelog", icon: "news", label: t("changelog"), aside: APP_VERSION, onClick: go("help.changelog") },
  ];
  /** After them. */
  const links = menuLinks(t, open);
  return { title: t("more"), items, links, reveal, saveNow: () => ed.flush(), themeChanged: () => ed.refreshChrome() };
}

/** ☰ ▸ Toolbar: hide the groups this person never uses. */
export function useToolbarOptions() {
  const ed = useEditor();
  const hide = useEditorState((st) => st.toolbarHide);
  return { hide, set: (k: keyof typeof hide, v: boolean) => setToolbarHide(ed, { ...hide, [k]: v }) };
}
