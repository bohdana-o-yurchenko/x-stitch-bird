"use client";

import { useEffect, useState } from "react";
import { seenMarks } from "@/editor/seenMarks";

const KEY = "queueIntroSeen";

/** How the queue works (SPEC §15.73), shown once — on this device or, signed in, on any. */
export function useQueueIntro() {
  // answered on the first render (the Projects pages render in the browser only, once the account's records are here);
  // still waiting for them (the account can't be reached): nothing yet
  const [shown, setShown] = useState(() => seenMarks.now(KEY) === false);
  useEffect(() => {
    let gone = false;
    void seenMarks.has(KEY).then((seen) => !gone && setShown(!seen));
    return () => void (gone = true);
  }, []);
  return {
    shown,
    close: () => {
      setShown(false);
      seenMarks.mark(KEY);
    },
  };
}
