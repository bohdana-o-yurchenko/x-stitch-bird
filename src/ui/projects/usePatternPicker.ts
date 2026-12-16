"use client";

import { useMemo, useState } from "react";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { useCoverage } from "../stash/useCoverage";

/**
 * Picking a pattern for a new project, without its layout (mobile plan 2.3): the patterns on this device (and the
 * account's), searched, most of what's needed already in the stash first when asked. Shared by the laptop's dialog and
 * the phone's sheet.
 */
export function usePatternPicker(lib: Library, patterns: PatternSummary[]) {
  const [query, setQuery] = useState("");
  const [fromStash, setFromStash] = useState(false);
  const coverage = useCoverage(lib);
  // most of it in the stash first (as known), then the latest
  const share = (id: string) => {
    const c = coverage?.get(id);
    return c?.all ? c.have / c.all : 0;
  };
  const sorted = useMemo(() => [...patterns].sort((a, b) => (fromStash ? share(b.id) - share(a.id) : 0) || b.updatedAt - a.updatedAt),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patterns, coverage, fromStash]);
  const shown = sorted.filter((p) => !query.trim() || p.name.toLowerCase().includes(query.trim().toLowerCase()));
  return { query, setQuery, fromStash, setFromStash, coverage, shown };
}
