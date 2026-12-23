"use client";

import { useEffect, useState } from "react";
import type { SpecialDef } from "@/core/pattern/types";
import { isBuiltInSpecial } from "@/core/specials/specials";
import type { PatternSummary } from "@/editor/types";

/** A stitch's panel without its looks: the designs that use it, and **Play** — the stitches sewn one by one. */
export function useStitchCard(def: SpecialDef, uses: Map<string, PatternSummary[]> | null) {
  /** While playing: how many stitches are sewn so far. */
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => {
    if (shown === null) return;
    const done = shown >= def.lines.length, next = setTimeout(() => setShown(done ? null : shown + 1), done ? 900 : 550);
    return () => clearTimeout(next);
  }, [shown, def.lines.length]);
  return {
    builtIn: isBuiltInSpecial(def.id),
    lines: shown === null ? def.lines : def.lines.slice(0, shown),
    play: () => setShown(0),
    /** Null while the designs are read. */
    patterns: uses && (uses.get(def.id) ?? []),
  };
}
