"use client";

import { useEffect, useState } from "react";
import type { PatternDetails } from "@/core/pattern/stats";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";

/** Its figures (SPEC §15.36), worked out once shown. */
export function useDesignDetails(lib: Library, p: PatternSummary) {
  const [d, setD] = useState<PatternDetails | null>(null);
  useEffect(() => {
    let live = true;
    void lib.details(p).then((x) => live && setD(x));
    return () => {
      live = false;
    };
  }, [lib, p]);
  return d;
}
