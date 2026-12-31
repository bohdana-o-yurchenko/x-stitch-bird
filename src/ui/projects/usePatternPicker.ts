"use client";

import { useMemo, useState } from "react";
import { pickDesigns } from "@/core/projects/pickDesigns";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { useCoverage } from "../stash/useCoverage";

/**
 * Picking a design for a project — a new one, or one to link it to — without its layout (mobile plan 2.3): the designs on
 * this device (and the account's), searched, most of what's needed already in the stash first when asked. Shared by the
 * laptop's dialogs and the phone's sheet.
 */
export function usePatternPicker(lib: Library, patterns: PatternSummary[]) {
  const [query, setQuery] = useState("");
  const [fromStash, setFromStash] = useState(false);
  const coverage = useCoverage(lib);
  const shown = useMemo(() => pickDesigns(patterns, { query, fromStash, coverage }), [patterns, query, fromStash, coverage]);
  return { query, setQuery, fromStash, setFromStash, coverage, shown };
}
