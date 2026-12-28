"use client";

import { progressStore } from "@/editor/progress";
import { projectsStore } from "@/editor/projects";
import { useProgress } from "./useProgress";

/** My stats' Try again: whether the days couldn't be read, and reading them and the projects once more. */
export function useStatsReload() {
  const { failed } = useProgress();
  return {
    failed,
    reload: () => {
      void projectsStore.reload();
      void progressStore.reload();
    },
  };
}
