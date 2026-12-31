"use client";

import { useState } from "react";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { usePatternPicker } from "./usePatternPicker";

/** A design to link to a project, picked as in New project. */
export function useLinkDesign(lib: Library, patterns: PatternSummary[]) {
  const pick = usePatternPicker(lib, patterns);
  const [picked, setPicked] = useState<PatternSummary | null>(null);
  return { pick, picked, setPicked };
}
