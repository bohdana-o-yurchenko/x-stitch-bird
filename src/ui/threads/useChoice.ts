"use client";

import { useState } from "react";

/**
 * A choice remembered in this browser (a page's view, its sort). Read on the first render, so the page is drawn as
 * chosen straight away (no default first, then a re-sort): only for pages that render in the browser alone
 * (`dynamic(…, { ssr: false })` — My patterns, Floss, Beads, Fabrics, Projects).
 */
export function useChoice<T extends string>(key: string, options: readonly T[], fallback: T) {
  const [value, set] = useState<T>(() => {
    try {
      const v = localStorage.getItem(key) as T | null;
      return v && options.includes(v) ? v : fallback;
    } catch {
      return fallback;
    }
  });
  return [value, (v: T) => {
    set(v);
    try {
      localStorage.setItem(key, v);
    } catch {}
  }] as const;
}

/** A value remembered in this browser, read on the first render (as `useChoice`); null when there's none. */
export function remembered(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
