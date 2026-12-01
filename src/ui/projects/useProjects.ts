"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { Level } from "@/core/access/access";
import { plan, type Plan } from "@/core/projects/plan";
import { projectsStore, stashLook, type ProjectsState } from "@/editor/projects";
import { useFeature } from "../account/useFeature";
import { useSession } from "../account/useSession";
import { useStash } from "../stash/useStash";

const NONE: ProjectsState = { items: null, failed: false };

/** The signed-in user's projects (SPEC §15.71), behind their feature (§15.68). */
export function useProjects(): ProjectsState & { level: Level } {
  const level = useFeature("projects");
  const { data } = useSession();
  const user = level === "none" ? null : (data?.user?.id ?? null);
  useEffect(() => projectsStore.load(user), [user]);
  const s = useSyncExternalStore(projectsStore.subscribe, projectsStore.get, () => NONE);
  return { ...(user ? s : NONE), level };
}

/** Projects and the stash together: who books what, what's short, what to buy (SPEC §15.72). Null until both are read. */
export function usePlan(): Plan | null {
  const { items: projects } = useProjects();
  const { items: stash } = useStash();
  return useMemo(() => (projects && stash ? plan([...projects.values()], [...stash.values()], stashLook) : null), [projects, stash]);
}
