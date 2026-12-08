"use client";

import { useEffect, useState } from "react";
import type { CustomColor } from "@/core/pattern/types";
import type { Library } from "@/editor/library";
import { noteOwnColours } from "@/editor/projects";

/** One's own floss and beads (from the account; the last read at once). */
export function useOwnColours(lib: Library): CustomColor[] {
  const [own, setOwn] = useState<CustomColor[]>(() => lib.peekThreads() ?? []);
  useEffect(() => {
    let live = true;
    void lib.threads().then((list) => {
      if (!list) return;
      // the plan asks whether a stand-in of one's own is floss or a bead
      noteOwnColours(list);
      if (live) setOwn(list);
    });
    return () => {
      live = false;
    };
  }, [lib]);
  return own;
}
