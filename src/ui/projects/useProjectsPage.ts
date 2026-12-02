"use client";

import { useEffect, useMemo, useState } from "react";
import { createLibrary } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { useRouter } from "@/i18n/navigation";
import { useSignedInOnly } from "../account/useSignedInOnly";
import { useStash } from "../stash/useStash";
import { useFreshNeeds } from "./parts";
import { usePlan, useProjects } from "./useProjects";

/**
 * What the Projects pages need (SPEC §15.71): signed in, stitching (else back to My patterns), the projects,
 * the stash, the plan over both, and the account's patterns (names, pictures, when they changed).
 */
export function useProjectsPage() {
  const router = useRouter();
  const lib = useMemo(() => createLibrary(), []);
  const { session, isPending, allowed } = useSignedInOnly();
  const projects = useProjects();
  const stash = useStash();
  const plan = usePlan();
  const [patterns, setPatterns] = useState<PatternSummary[] | null>(null);
  const canEdit = projects.level === "use";

  useEffect(() => {
    if (isPending || !session?.user) return;
    lib.setSignedIn(true);
    void lib.list().then(setPatterns, () => setPatterns([]));
  }, [lib, isPending, session?.user]);
  // signed in, with no projects of one's own to read: back to the patterns (after the answer had time to come)
  useEffect(() => {
    if (!allowed || projects.level !== "none") return;
    const timer = setTimeout(() => router.replace("/patterns"), 1500);
    return () => clearTimeout(timer);
  }, [allowed, projects.level, router]);
  useFreshNeeds(lib, projects.items, patterns, canEdit);

  return { lib, allowed: allowed && projects.level !== "none", projects, stash, plan, patterns, canEdit, refreshPatterns: () => void lib.list().then(setPatterns) };
}
