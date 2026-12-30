"use client";

import { useCallback, useState } from "react";
import type { Uses } from "@/editor/library";

/** What one's designs use (a colour, a fabric, a stitch): `uses` null while it isn't known, `usesFailed` when it couldn't be read. The page calls `loadUses`. */
export function useUses(read: () => Promise<Uses | null>, peek?: () => Uses | undefined) {
  const [uses, setUses] = useState<Uses | null>(() => peek?.() ?? null);
  const [usesFailed, setUsesFailed] = useState(false);
  const loadUses = useCallback(() => void read().then((m) => (m ? setUses(m) : setUsesFailed(true)), () => setUsesFailed(true)), [read]);
  const retryUses = () => {
    setUsesFailed(false);
    loadUses();
  };
  return { uses, usesFailed: usesFailed && !uses, loadUses, retryUses };
}
