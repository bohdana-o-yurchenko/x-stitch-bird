"use client";

import { useState } from "react";
import { local } from "@/core/storageKey";
import { remembered } from "../threads/useChoice";

const KEY = "queueIntroSeen";

/** How the queue works (SPEC §15.73), shown once. */
export function useQueueIntro() {
  // read on the first render (the Projects pages render in the browser only)
  const [shown, setShown] = useState(() => !remembered(KEY));
  return {
    shown,
    close: () => {
      setShown(false);
      try {
        local.set(KEY, "1");
      } catch {}
    },
  };
}
