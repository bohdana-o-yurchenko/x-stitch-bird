"use client";

import { useEffect, useMemo, useState } from "react";
import { createLibrary } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { useStash } from "../stash/useStash";
import { useFreshNeeds } from "./parts";
import { usePlan, useProjects } from "./useProjects";

/**
 * What the Projects pages need (SPEC §15.71): signed in, stitching, the projects,
 * the stash, the plan over both, and the account's patterns (names, pictures, when they changed).
 */
export function useProjectsPage() {
  const lib = useMemo(() => createLibrary(), []);
  const { allowed } = useSignedInOnly();
  const projects = useProjects();
  const stash = useStash();
  const plan = usePlan();
  const [patterns, setPatterns] = useState<PatternSummary[] | null>(null);
  const canEdit = projects.level === "use";

  // signed in, or offline the one here last time (W1): this device's patterns, the account's too when reachable
  useEffect(() => {
    if (!allowed) return;
    lib.setSignedIn(true);
    void lib.list().then(setPatterns, () => setPatterns([]));
    return lib.onList(() => void lib.list().then(setPatterns, () => {}));
  }, [lib, allowed]);
  const { needsFailed, retryNeeds } = useFreshNeeds(lib, projects.items, patterns, canEdit);

  return { lib, allowed: allowed && projects.level !== "none", projects, stash, plan, patterns, canEdit, needsFailed, retryNeeds, refreshPatterns: () => void lib.list().then(setPatterns) };
}
