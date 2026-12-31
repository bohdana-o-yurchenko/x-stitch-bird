"use client";

import { useEffect, useState } from "react";
import type { Project } from "@/core/projects/projects";
import { sharedLibrary } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";

/** What the pictures of the projects in focus are drawn from: the designs of this account. */
export function useFocusPictures() {
  const lib = sharedLibrary();
  const [patterns, setPatterns] = useState<PatternSummary[]>([]);
  // without them a design's picture is just not there: the name says which project it is
  useEffect(() => void lib.list().then(setPatterns, () => {}), [lib]);
  return { lib, patternOf: (p: Project) => patterns.find((x) => x.id === p.patternId) };
}
