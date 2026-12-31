"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { keepNeeded, type Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { projectPhotoUrl, projectsStore } from "@/editor/projects";
import { requestStart } from "@/editor/startRequest";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, useRouter } from "@/i18n/navigation";
import { useStitchOnly } from "../account/mode";
import { showError, showToast } from "../common/PageToast";
import { ensureRoom } from "../common/RoomDialog";
import type { MenuItem } from "../common/widgets";
import { useImportProgress } from "./useImportProgress";
import { pickProjectPhoto } from "./projectPhoto";

/** ↑ ↓ of a project among those of its status. */
export type QueueMove = { first: boolean; last: boolean; by: (d: -1 | 1) => void };

type ProjectMenuDialog = "delete" | "link" | null;

/**
 * ⋯ of a project (SPEC §15.77): what isn't edited where it shows — a kit's photo (and a chart from it), linking a
 * pattern, Delete… — the same menu on its card and its page: its items and the dialogs they open.
 */
export function useProjectMenu({ project: p, canEdit, onDeleted, onNotice, lib, patterns, move, focus, inList }: {
  project: Project;
  lib: Library;
  /** The account's patterns, to link one to a project that has none. */
  patterns: PatternSummary[] | null;
  canEdit: boolean;
  onDeleted?: () => void;
  onNotice: (text: string) => void;
  move?: QueueMove;
  /** ★, where the menu has it too. */
  focus?: { on: boolean; toggle: () => void };
  /** The list's ⋯ says that a question follows ("Delete…"), as its boards write it; the project's page is lane B's. */
  inList?: boolean;
}) {
  const t = useTranslations("projectsPage");
  const tAll = useTranslations();
  const router = useRouter();
  const [dialog, setDialog] = useState<ProjectMenuDialog>(null);
  // stitching only (SPEC §15.80): no chart made from the kit's photo (that's the editor)
  const stitchOnly = !!useStitchOnly();
  const importProgress = useImportProgress();
  const photo = async () => {
    const image = await pickProjectPhoto(onNotice, t);
    if (image) await projectsStore.update(p.id, { image });
  };
  // a kit's photo → the editor's "From a photo" start (SPEC §15.71); the pattern made is then linked here
  const chart = async () => {
    // a new pattern: only while the account has room for one (QW5)
    if (!(await ensureRoom("pattern"))) return;
    const url = p.image ? await projectPhotoUrl(p.image) : null;
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    requestStart({ kind: "image", file: new File([blob], `${p.name}.jpg`, { type: blob.type || "image/jpeg" }) });
    router.push(EDITOR);
  };
  // as a design's ⋯ (SPEC §15.83): open first, what's done with it, Delete last
  const remove: MenuItem = { label: t(inList ? "deleteMore" : "delete"), testId: "project-delete", icon: "trash", danger: true, onClick: () => setDialog("delete") };
  // without Pro a project is only looked at — or deleted: one's own data is never stuck (SPEC §15.68)
  // its place first: ★, up and down the queue
  const place: MenuItem[] = [
    ...(focus ? [{ label: t(focus.on ? "unstar" : "star"), testId: "project-focus", icon: "star" as const, onClick: focus.toggle }] : []),
    ...(move ? [
      { label: t("moveUp"), testId: "project-up", icon: "up" as const, disabled: move.first, onClick: () => move.by(-1) },
      { label: t("moveDown"), testId: "project-down", icon: "lower" as const, disabled: move.last, onClick: () => move.by(1) },
    ] : []),
  ];
  const items: MenuItem[] = !canEdit ? [remove] : [
    ...(place.length ? [...place, "-" as const] : []),
    ...(p.patternId && !stitchOnly && patterns?.some((x) => x.id === p.patternId) ? [{ label: t("openPatternButton"), testId: "project-open-design", icon: "link" as const, onClick: () => void lib.openable(p.patternId!).then((ok) => (ok ? router.push({ pathname: EDITOR, query: { open: p.patternId! } }) : onNotice(tAll("home.notOnDevice")))) }] : []),
    { label: t("progressFromFile"), testId: "project-progress-file", icon: "clock", onClick: () => void importProgress(p, onNotice) },
    ...(!p.patternId && !p.file ? [
      { label: p.image ? t("changePhoto") : t("addPhoto"), testId: "project-photo", icon: "image" as const, onClick: () => void photo() },
      ...(p.image && !stitchOnly ? [{ label: t("chartFromPhoto"), testId: "project-chart-photo", icon: "grid" as const, onClick: () => void chart() }] : []),
      ...(patterns?.length ? [{ label: t("linkPattern"), testId: "project-link-design", icon: "chain" as const, onClick: () => setDialog("link") }] : []),
    ] : []),
    "-",
    remove,
  ];
  return {
    items,
    dialog,
    closeDialog: () => setDialog(null),
    /** Link a pattern of the account to this project: its needs come from the pattern from then on. */
    link: async (pattern: PatternSummary) => {
      const needs = await lib.needsOf(pattern.id, p.fabric, pattern);
      await projectsStore.update(p.id, (q) => keepNeeded({ ...q, patternId: pattern.id, image: undefined, needs, ...(needs ? { needsAt: pattern.updatedAt } : {}) }));
    },
    remove: async () => {
      const undo = await projectsStore.remove(p.id);
      if (!undo) return showError(t("notSaved"));
      onDeleted?.();
      // Undo puts back the project and every day of its progress
      showToast(t("deletedToast", { name: p.name }), undo);
    },
  };
}
