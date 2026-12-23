"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { HeaderMenu } from "@/editor/store/editorStore";
import { useRouter } from "@/i18n/navigation";
import { useRole } from "../account/useRole";
import { exportItems } from "../common/exportItems";
import type { MenuItem } from "../common/widgets";
import { useCommand, useEditor, useEditorState } from "../hooks/editor";

/** The guide holding this menu open, if it does. */
export function useReveal(menu: HeaderMenu) {
  return useEditorState((st) => (st.menuReveal?.menu === menu ? st.menuReveal.path : null));
}

/**
 * Pattern ▾ — the pattern as a file: new, open, the work file, and — set apart under its heading — Export: the
 * finished chart, to stitch from or for other apps. Its state lives in the side panel.
 */
export function usePatternMenu() {
  const t = useTranslations("fileMenu");
  const run = useCommand();
  const go = (command: string, args?: unknown) => () => void run(command, args);
  const reveal = useReveal("pattern");
  const ed = useEditor();
  const router = useRouter();
  const signedIn = useEditorState((st) => !!st.account);
  const stitch = useRole("stitch");
  // Start a project from this pattern (SPEC §15.71): the Projects page, its New project dialog on this pattern
  const startProject = () => {
    ed.flush();
    router.push(`/projects?new=${encodeURIComponent(ed.doc.id)}`);
  };
  // Open: the patterns page (SPEC §15.36) — changes so far go to the library first
  const openPatterns = () => {
    ed.flush();
    router.push("/patterns");
  };
  const items: MenuItem[] = [
    { id: "new", label: t("new"), items: [
      { id: "newBlank", label: t("newBlank"), hint: t("newBlankHint"), onClick: go("file.new") },
      { label: t("newFromImage"), hint: t("newFromImageHint"), onClick: go("image.pick") },
      { id: "newFromOxs", label: t("newFromOxs"), hint: t("newFromOxsHint"), onClick: go("file.newFromOxs") },
      { id: "newFromPdf", label: t("newFromPdf"), hint: t("newFromPdfHint"), onClick: go("file.newFromPdf") },
    ] },
    // signed out there is one pattern, the open one (SPEC §15.37): Open… is for the account's
    ...(signedIn ? [{ id: "open", label: t("open"), hint: t("openHintAccount"), onClick: openPatterns }] : []),
    ...(signedIn && stitch === "use" ? [{ id: "startProject", label: t("startProject"), hint: t("startProjectHint"), onClick: startProject }] : []),
    "-",
    // the work file and the .oxs are easy to mix up: either asks first, saying which is which (SPEC §15.45)
    { id: "download", label: t("download"), hint: t("downloadHint"), onClick: go("file.chooseFile") },
    { id: "loadFile", label: t("loadFile"), hint: t("loadFileHint"), onClick: go("file.pickToLoad") },
    // Export: in the list itself, under a heading of its own
    "-",
    { id: "export", heading: t("export") },
    // the same items wherever a pattern is exported (a project's own pattern too)
    ...exportItems(t, (c) => void (c === "pdfChart" ? run("file.exportChartPdf") : c === "pdfPk" ? run("file.exportPatternKeeper") : run("file.export", c))),
  ];
  return { label: t("label"), items, reveal };
}

export type PatternMenuVM = ReturnType<typeof usePatternMenu>;

/** The open pattern's name. */
export function usePatternName() {
  return useEditorState((st) => st.doc.name);
}

/** The name as it's typed: the pattern is renamed when the field is left. */
export function useNameDraft(name: string) {
  const run = useCommand();
  const [value, setValue] = useState(name);
  return { value, setValue, rename: () => run("pattern.rename", value) };
}
