"use client";

import { useEffect, useState } from "react";
import { sharedLibrary } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { useStash } from "../stash/useStash";
import { useFreshNeeds } from "./useFreshNeeds";
import { usePlan, useProjects } from "./useProjects";

/**
 * What the Projects pages need (SPEC §15.71): signed in, stitching, the projects,
 * the stash, the plan over both, and the account's patterns (names, pictures, when they changed).
 */
export function useProjectsPage() {
  const lib = sharedLibrary();
  const { allowed } = useSignedInOnly();
  const projects = useProjects();
  const stash = useStash();
  const plan = usePlan();
  const [patterns, setPatterns] = useState<PatternSummary[] | null>(null);
  // the designs can't be read (New project's picker says so, with Try again)
  const [patternsFailed, setPatternsFailed] = useState(false);
  const canEdit = projects.level === "use";

  // signed in, or offline the one here last time (W1): this device's patterns, the account's too when reachable
  useEffect(() => {
    if (!allowed) return;
    const read = (l: PatternSummary[]) => {
      setPatterns(l);
      setPatternsFailed(false);
    };
    void lib.list().then(read, () => {
      setPatterns([]);
      setPatternsFailed(true);
    });
    return lib.onList(() => void lib.list().then(read, () => {}));
  }, [lib, allowed]);
  const { needsFailed, retryNeeds } = useFreshNeeds(lib, projects.items, patterns, canEdit);

  return { lib, allowed: allowed && projects.level !== "none", projects, stash, plan, patterns, canEdit, needsFailed, retryNeeds, refreshPatterns: () => void lib.list().then(setPatterns),
    patternsFailed, retryPatterns: () => void lib.list().then((l) => {
      setPatterns(l);
      setPatternsFailed(false);
    }, () => {}) };
}
