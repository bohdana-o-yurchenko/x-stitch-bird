"use client";

import { useEffect, useState, type RefObject } from "react";

/** How many popovers (menus, lists, panels) are open: Esc closes them first, not the dialog under them. */
export const openPopovers = { count: 0 };

/** Where a popover sits on the screen (position: fixed). */
export type PopoverPos = { top?: number; bottom?: number; left?: number; right?: number; maxHeight?: number; minWidth?: number };

/**
 * Places a popover (a menu, a combobox's list) by its anchor: below it, or above when the anchor is low and there's
 * more room there; from the anchor's left edge, or its right one in the right half. `match`: as wide as the anchor.
 */
export function placeBy(anchor: Element, match = false): PopoverPos {
  const r = anchor.getBoundingClientRect();
  const below = window.innerHeight - r.bottom, above = r.top;
  const v = below < 320 && above > below ? { bottom: window.innerHeight - r.top + 6, maxHeight: above - 16 } : { top: r.bottom + 6, maxHeight: below - 16 };
  const h = match || r.left < window.innerWidth / 2 ? { left: r.left } : { right: window.innerWidth - r.right };
  return { ...v, ...h, ...(match ? { minWidth: r.width } : {}) };
}

/**
 * A popover's place while it's open: `place()` sets it (call it when opening it); it follows the anchor on scroll and
 * resize, and it closes on Esc or a press outside both (`inside`: what else counts as inside, e.g. "[role=menu]" for
 * submenus). `hold`: something else keeps it open (the guide) — outside presses don't close it then.
 */
export function usePopover(anchor: RefObject<Element | null>, { open, onClose, inside, match, hold }: { open: boolean; onClose: () => void; inside?: string; match?: boolean; hold?: boolean }) {
  const [pos, setPos] = useState<PopoverPos | null>(null);
  const place = () => {
    if (anchor.current) setPos(placeBy(anchor.current, match));
  };
  useEffect(() => {
    if (!open) return;
    openPopovers.count++;
    const place = () => anchor.current && setPos(placeBy(anchor.current, match));
    const outside = (e: PointerEvent) => {
      const t = e.target as Element;
      if (hold || anchor.current?.contains(t) || (inside && t.closest?.(inside))) return;
      onClose();
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("pointerdown", outside);
    window.addEventListener("keydown", esc);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      openPopovers.count--;
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("keydown", esc);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, onClose, inside, anchor, hold, match]);
  // kept after closing: a popover going out stays where it was
  return { pos, place };
}

/** The corner of a popover at `pos` that is next to its button: it grows from there (`motion.popIn`). */
export const popCorner = (pos: PopoverPos) => `${pos.left === undefined && pos.right !== undefined ? "100%" : "0"} ${pos.top === undefined && pos.bottom !== undefined ? "100%" : "0"}`;

/** The style of a fixed popover at `pos`. */
export const popoverStyle = (pos: PopoverPos) => ({
  position: "fixed" as const,
  top: pos.top ?? "auto",
  bottom: pos.bottom ?? "auto",
  left: pos.left ?? "auto",
  right: pos.right ?? "auto",
  maxHeight: pos.maxHeight,
  minWidth: pos.minWidth,
  "--from": popCorner(pos),
});
