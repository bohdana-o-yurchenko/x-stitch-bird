"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { Translate } from "@/core/labels/keyLabel";
import type { Library, PatternExport } from "@/editor/library";
import { projectFile, projectsStore } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, useRouter } from "@/i18n/navigation";
import { downloadFile } from "@/platform/files";
import { useRoles } from "../account/mode";
import { usePreview } from "../common/Tiles";
import { ensureRoom } from "../common/RoomDialog";
import { projectNeeds } from "@/editor/projectNeeds";

/**
 * A project's files without their layout (SPEC §15.88, §15.92): the file it was made from, downloaded any time and
 * (with the designing role) opened as a pattern of one's own, made only then; that pattern, exported with the
 * editor's own Export items. One thing at a time; what couldn't be done is said.
 */
export function useProjectFiles({ p, lib, pattern, canEdit, onPatterns, onNotice }: { p: Project; lib: Library; pattern: PatternSummary | undefined; canEdit: boolean; onPatterns: () => void; onNotice: (text: string) => void }) {
  const t = useTranslations("projectsPage");
  const root = useTranslations();
  const router = useRouter();
  const roles = useRoles();
  const designer = !!roles?.design;
  const [busy, setBusy] = useState<string | null>(null);
  const couldOpen = designer && canEdit && !!p.file && !pattern;
  /** One thing at a time; what couldn't be done is said. */
  const doing = async (what: string, act: () => Promise<boolean>) => {
    setBusy(what);
    const ok = await act().catch(() => false);
    setBusy(null);
    if (!ok) onNotice(t("fileProblem"));
  };
  const download = () => doing("file", async () => {
    const blob = await projectFile(p.file!);
    if (!blob) return false;
    downloadFile(p.file!.name, blob);
    return true;
  });
  const openIt = () => doing("open", async () => {
    const blob = await projectFile(p.file!);
    const made = blob && (await lib.addFile(new File([blob], p.file!.name)));
    if (!made) return false;
    const needs = await projectNeeds(lib, { ...p, patternId: made.id }, p.fabric);
    if (!(await projectsStore.update(p.id, (q) => ({ ...q, patternId: made.id, ...(needs ? { needs, needsAt: made.updatedAt } : {}) })))) return false;
    onPatterns();
    router.push({ pathname: EDITOR, query: { open: made.id } });
    return true;
  });
  return {
    designer, busy, couldOpen, download,
    open: async () => {
      // the file becomes a pattern: only while the account has room for one (QW5, offline too) — else the dialog says so
      if (await ensureRoom("pattern")) await openIt();
    },
    save: (as: PatternExport) => {
      setBusy(as);
      void lib.exportPattern(pattern!.id, as, root as unknown as Translate).then((r) => {
        setBusy(null);
        if (r === "failed") onNotice(t("fileProblem"));
        if (r === "nothing") onNotice(root("toasts.pkNothing"));
      });
    },
  };
}

/** The own pattern's card: its picture and its crosses, once its details are read (its summary's, until then). */
export function useOwnPattern(lib: Library, pattern: PatternSummary) {
  const src = usePreview(lib, pattern);
  const [details, setDetails] = useState(pattern.details ?? null);
  useEffect(() => {
    let live = true;
    void lib.details(pattern).then((d) => live && d && setDetails(d));
    return () => {
      live = false;
    };
  }, [lib, pattern]);
  return { src, details };
}
