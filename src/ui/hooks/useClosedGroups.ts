"use client";

import { useState } from "react";
import { cleanClosed, isClosed, withClosed } from "@/core/closedGroups";
import { readStored, writeStored } from "@/core/storedJson";

const KEY = "closedGroups";

/**
 * Which groups of a page are closed, remembered in this browser; `atFirst`: the ones that start closed. Read on the
 * first render, so nothing opens or folds after the paint: only for pages that render in the browser alone, as
 * `useChoice`.
 */
export function useClosedGroups(page: string, atFirst: readonly string[] = []) {
  const [all, setAll] = useState(() => readStored(KEY, cleanClosed));
  return {
    isClosed: (group: string) => isClosed(all, page, group, atFirst),
    setClosed: (group: string, closed: boolean) => {
      // read again: another tab may have closed a group of another page since
      const next = withClosed(readStored(KEY, cleanClosed), page, group, closed, atFirst);
      setAll(next);
      writeStored(KEY, next);
    },
  };
}
