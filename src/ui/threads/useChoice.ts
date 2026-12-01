"use client";

import { useEffect, useState } from "react";

/** A choice remembered in this browser (a page's view, its sort) — read after the first render. */
export function useChoice<T extends string>(key: string, options: readonly T[], fallback: T) {
  const [value, set] = useState<T>(fallback);
  useEffect(() => {
    // read once after the first render (the server has no localStorage)
    try {
      const v = localStorage.getItem(key) as T | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (v && options.includes(v)) set(v);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return [value, (v: T) => {
    set(v);
    try {
      localStorage.setItem(key, v);
    } catch {}
  }] as const;
}
