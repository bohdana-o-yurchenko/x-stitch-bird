"use client";

import { useEffect, useRef, useState } from "react";
import { isOpen, type Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { needsStale, projectsStore } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import { projectNeeds } from "@/editor/projectNeeds";

/**
 * Open projects whose pattern changed since they read it, or never read (its pattern, else its file): read again
 * (only by someone who may change them). Gives back the ids that couldn't be read, and Try again.
 */
export function useFreshNeeds(lib: Library, projects: ReadonlyMap<string, Project> | null, patterns: PatternSummary[] | null, canEdit: boolean) {
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set<string>());
  const [round, setRound] = useState(0);
  // being read now: not asked twice while the list changes
  const reading = useRef(new Set<string>());
  useEffect(() => {
    if (!projects || !patterns || !canEdit) return;
    for (const p of projects.values()) {
      const pattern = p.patternId ? patterns.find((x) => x.id === p.patternId) : undefined;
      if (!isOpen(p.status) || p.needs?.manual || failed.has(p.id) || reading.current.has(p.id)) continue;
      if (pattern ? !needsStale(p, pattern) : p.needs || !p.file) continue;
      const read = pattern ? lib.needsOf(pattern.id, p.fabric, pattern) : projectNeeds(lib, p, p.fabric);
      reading.current.add(p.id);
      void read.catch(() => null).then(async (needs) => {
        if (needs) await projectsStore.applyMany([{ id: p.id, change: "project.needsRead", args: [needs, pattern?.updatedAt ?? 0] }]);
        reading.current.delete(p.id);
        if (!needs) setFailed((f) => new Set(f).add(p.id));
      });
    }
  }, [projects, patterns, canEdit, lib, failed, round]);
  return {
    needsFailed: failed,
    retryNeeds: () => {
      setFailed(new Set());
      setRound((r) => r + 1);
    },
  };
}
