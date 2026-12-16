"use client";

import { useEffect } from "react";
import { isOpen, keepNeeded, type Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { needsStale, projectsStore } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";

/** Open projects whose pattern changed since they read it: read again (only by someone who may change them). */
export function useFreshNeeds(lib: Library, projects: ReadonlyMap<string, Project> | null, patterns: PatternSummary[] | null, canEdit: boolean) {
  useEffect(() => {
    if (!projects || !patterns || !canEdit) return;
    for (const p of projects.values()) {
      const pattern = p.patternId ? patterns.find((x) => x.id === p.patternId) : undefined;
      if (!isOpen(p.status) || !pattern || p.needs?.manual || !needsStale(p, pattern)) continue;
      void lib.needsOf(pattern.id, p.fabric, pattern).then((needs) => needs && projectsStore.update(p.id, (q) => keepNeeded({ ...q, needs, needsAt: pattern.updatedAt })));
    }
  }, [projects, patterns, canEdit, lib]);
}
