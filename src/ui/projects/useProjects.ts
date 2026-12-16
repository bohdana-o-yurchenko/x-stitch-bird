"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { Level } from "@/core/access/access";
import { plan, type Plan } from "@/core/projects/plan";
import { projectsStore, stashLook, type ProjectsState } from "@/editor/projects";
import { useRole } from "../account/useRole";
import { useAccountUser } from "../account/useAccountUser";
import { useStash } from "../stash/useStash";

const NONE: ProjectsState = { items: null, failed: false };

/** The signed-in user's projects (SPEC §15.71), stitching's (§15.79). */
export function useProjects(): ProjectsState & { level: Level } {
  const level = useRole("stitch");
  // the person signed in — or, before the session is known or offline, the one here last time (W1)
  const account = useAccountUser();
  const user = level === "none" ? null : account;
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
