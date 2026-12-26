"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useFloatHost } from "./host";
import { useLayer } from "./layers";

/** Where a popover sits on the screen (position: fixed). */
export type PopoverPos = { top?: number; bottom?: number; left?: number; right?: number; maxHeight?: number; minWidth?: number };

/** Between a button and what opens by it. */
const GAP = 4;

/**
 * Places a popover (a menu, a list) by its anchor: below it, or above when the anchor is low and there's more room
 * there; from the anchor's left edge, or its right one in the right half. `match`: as wide as the anchor. `host`: the
 * frame it is drawn in, in place of the window.
 */
export function placeBy(anchor: Element, match = false, host: Element | null = null): PopoverPos {
  const a = anchor.getBoundingClientRect(), f = host?.getBoundingClientRect() ?? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
  const r = { left: a.left - f.left, right: a.right - f.left, top: a.top - f.top, bottom: a.bottom - f.top, width: a.width };
  const below = f.height - r.bottom, above = r.top;
  const v = below < 320 && above > below ? { bottom: f.height - r.top + GAP, maxHeight: above - GAP - 8 } : { top: r.bottom + GAP, maxHeight: below - GAP - 8 };
  const h = match || r.left < f.width / 2 ? { left: r.left } : { right: f.width - r.right };
  return { ...v, ...h, ...(match ? { minWidth: r.width } : {}) };
}

/**
 * A popover's place while it's open: `place()` sets it (call it when opening it); it follows the anchor on scroll and
 * resize. Esc closes it when it is the top one (`onEscape`, else `onClose`); so does a press outside both (`inside`:
 * what else counts as inside, e.g. "[role=menu]" for submenus). `hold`: something else keeps it open (the guide) —
 * outside presses don't close it then. `pressedOut`: a press outside closed it, so the focus is where that press was.
 */
export function usePopover(anchor: RefObject<Element | null>, { open, onClose, onEscape, inside, match, hold }: { open: boolean; onClose: () => void; onEscape?: () => void; inside?: string; match?: boolean; hold?: boolean }) {
  const [pos, setPos] = useState<PopoverPos | null>(null);
  const pressedOut = useRef(false);
  const host = useFloatHost();
  const place = () => {
    if (anchor.current) setPos(placeBy(anchor.current, match, host));
  };
  useLayer(open && !host, onEscape ?? onClose);
  useEffect(() => {
    if (!open) return;
    pressedOut.current = false;
    const place = () => anchor.current && setPos(placeBy(anchor.current, match, host));
    const outside = (e: PointerEvent) => {
      const t = e.target as Element;
      if (hold || host || anchor.current?.contains(t) || (inside && t.closest?.(inside))) return;
      pressedOut.current = true;
      onClose();
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, onClose, inside, anchor, hold, match, host]);
  // kept after closing: a popover going out stays where it was
  return { pos, place, pressedOut };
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
