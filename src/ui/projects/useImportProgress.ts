"use client";

import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import { replaceProgress } from "@/editor/progress";
import { projectsStore, snapshot } from "@/editor/projects";
import { formatNumber } from "../kit";
import { useChange } from "./changes";
import { pickProgress, readProgressFile } from "./progressFile";

/**
 * Another app's progress put on a project (SPEC §15.81): its days replace the project's entirely (as often as wanted);
 * a project not started yet is being stitched now, from the file's first day. Said with Undo.
 */
export function useImportProgress() {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const run = useChange();
  /** `file`: one already in hand (shared to the app); else the picker. */
  return async (p: Project, onError: (text: string) => void, file?: File) => {
    const got = file ? await readProgressFile(file).catch(() => "failed" as const) : await pickProgress();
    if (!got) return;
    if (got === "failed") return onError(t("progressFailed"));
    const first = got.days[0]?.day;
    await run(async () => {
      const before = snapshot({ projects: [p.id] });
      const undo = await replaceProgress(p.id, got.days);
      if (!undo) return null;
      if (first) {
        const at = new Date(`${first}T12:00:00`).getTime();
        await projectsStore.update(p.id, (q) => {
          const started = Math.min(q.started ?? at, at);
          if (q.status === "active" || q.status === "paused" || q.status === "done") return { ...q, started };
          return { ...q, status: "active", started, events: [...(q.events ?? []).filter((e) => e.day !== first), { day: first, status: "active" as const }] };
        });
      }
      return async () => (await undo()) && (await before());
    }, () => t("progressReplaced", { app: got.app === "xrestyky" ? "Хрестики" : "Pattern Keeper", days: got.days.length, n: formatNumber(got.stitched, locale) }));
  };
}
