"use client";

import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** The place in the bar for the page's one main action: its element, once the shell has drawn it. */
export const BarSlot = createContext<HTMLElement | null>(null);

/**
 * A screen's one main action (the ＋), shown in the phone's bar (mobile plan 3.1). The bar and its place for it are
 * there from the first paint; the action comes into it — nothing moves.
 */
export function BarAction({ children }: { children: ReactNode }) {
  const slot = useContext(BarSlot);
  return slot ? createPortal(children, slot) : null;
}
