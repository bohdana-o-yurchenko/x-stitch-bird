"use client";

import { useTranslations } from "next-intl";
import { today } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { putProgress } from "@/editor/progress";
import { projectsStore } from "@/editor/projects";
import { showError } from "../common/PageToast";
import { useChange } from "../projects/changes";
import { keepProjectPhoto } from "../projects/projectPhoto";
import { useProgressOf } from "../projects/useProgress";

/** How far the project is, and today's crosses changed by a step: one logged change, with its toast and Undo. */
export function useQuickLog(p: Project) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const g = useProgressOf(p);
  const day = today();
  const was = g.entries.find((e) => e.day === day);
  const todays = g.days.find((d) => d.entry.day === day)?.stitches ?? 0;
  const log = (delta: number) => {
    const n = Math.max(-todays, delta);
    if (!n) return;
    void run(() => putProgress({ project: p.id, day, ...(was?.minutes ? { minutes: was.minutes } : {}), ...(was?.note ? { note: was.note } : {}), stitches: (was?.stitches ?? 0) + n }, was),
      () => t(n > 0 ? "loggedToast" : "loggedLessToast", { n: String(Math.abs(n)), day: t("todayWord") }));
  };
  return { g, todays, log };
}

/** A photo taken for a kit: kept at once, sent behind (also offline), with Undo. */
export function useCameraPhoto(p: Project) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  return async (file: File | undefined) => {
    if (!file) return;
    const before = p.image;
    const image = await keepProjectPhoto(file, showError, t);
    if (image) await run(() => projectsStore.update(p.id, { image }).then((ok) => (ok ? () => projectsStore.update(p.id, { image: before }) : null)), () => t(before ? "photoChanged" : "photoAdded"));
  };
}
