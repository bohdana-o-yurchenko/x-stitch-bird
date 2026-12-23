"use client";

import { useLocale, useTranslations } from "next-intl";
import { setToolbarHide } from "@/editor/toolbarPrefs";
import type { MenuItem } from "../common/widgets";
import { SOURCE_URL } from "../common/source";
import { APP_VERSION } from "../dialogs/ChangelogDialog";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";
import { useOpenPages } from "../nav/useOpenPages";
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
  /** Before the menu's own rows (language, theme, toolbar). */
  const items: MenuItem[] = [
    ...openPages,
    // the help opens beside the editor, so the work stays as it is
    { id: "help", label: h("menu"), hint: h("menuHint"), onClick: () => void window.open(`/${locale}/help`, "_blank", "noopener") },
    { id: "tip", label: tp("menu"), hint: tp("menuHint"), onClick: () => ed.store.setState({ tipCard: "menu" }) },
    { label: t("guide"), hint: t("guideHint"), onClick: go("help.guide") },
    { id: "changelog", label: t("changelog"), hint: t("changelogHint", { version: APP_VERSION }), onClick: go("help.changelog") },
  ];
  /** After them. */
  const links: MenuItem[] = [
    { id: "support", label: t("support"), hint: t("supportHint"), onClick: () => void window.open(`/${locale}/support`, "_blank", "noopener") },
    { id: "privacy", label: t("privacy"), onClick: () => void window.open(`/${locale}/privacy`, "_blank", "noopener") },
    { id: "source", label: t("source"), hint: t("sourceHint"), onClick: () => void window.open(SOURCE_URL, "_blank", "noopener") },
  ];
  return { title: t("more"), items, links, reveal, saveNow: () => ed.flush(), themeChanged: () => ed.refreshChrome() };
}

/** ☰ ▸ Toolbar: hide the groups this person never uses. */
export function useToolbarOptions() {
  const ed = useEditor();
  const hide = useEditorState((st) => st.toolbarHide);
  return { hide, set: (k: keyof typeof hide, v: boolean) => setToolbarHide(ed, { ...hide, [k]: v }) };
}
