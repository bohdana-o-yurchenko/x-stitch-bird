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
 * frame it is drawn in, in place of the window. `need`: how much room there has to be under it.
 */
export function placeBy(anchor: Element, match = false, host: Element | null = null, need = 320): PopoverPos {
  const a = anchor.getBoundingClientRect(), f = host?.getBoundingClientRect() ?? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
  const r = { left: a.left - f.left, right: a.right - f.left, top: a.top - f.top, bottom: a.bottom - f.top, width: a.width };
  const below = f.height - r.bottom, above = r.top;
  const v = below < need + GAP + 8 && above > below ? { bottom: f.height - r.top + GAP, maxHeight: above - GAP - 8 } : { top: r.bottom + GAP, maxHeight: below - GAP - 8 };
  const h = r.left < f.width / 2 ? { left: r.left } : { right: f.width - r.right };
  return { ...v, ...h, ...(match ? { minWidth: r.width } : {}) };
}

/**
 * A popover's place while it's open: `place()` sets it (call it when opening it); it follows the anchor on scroll and
 * resize. Esc closes it when it is the top one (`onEscape`, else `onClose`); so does a press outside both (`inside`:
 * what else counts as inside, e.g. "[role=menu]" for submenus). `under`: placed by it, not by the anchor. `hold`: something else keeps it open (the guide) —
 * outside presses don't close it then. `pressedOut`: a press outside closed it, so the focus is where that press was.
 */
export function usePopover(anchor: RefObject<Element | null>, { open, onClose, onEscape, inside, match, hold, need, under = anchor }: { open: boolean; under?: RefObject<Element | null>; onClose: () => void; onEscape?: () => void; inside?: string; match?: boolean; hold?: boolean; need?: number }) {
  const [pos, setPos] = useState<PopoverPos | null>(null);
  const pressedOut = useRef(false);
  const host = useFloatHost();
  const place = () => {
    if (under.current) setPos(placeBy(under.current, match, host, need));
  };
  useLayer(open && !host, onEscape ?? onClose);
  useEffect(() => {
    if (!open) return;
    pressedOut.current = false;
    const place = () => under.current && setPos(placeBy(under.current, match, host, need));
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
  }, [open, onClose, inside, anchor, under, hold, match, host, need]);
  // kept after closing: a popover going out stays where it was
  return { pos, place, pressedOut };
}

/** The style of a fixed popover at `pos`. */
export const popoverStyle = (pos: PopoverPos) => ({
  position: "fixed" as const,
  top: pos.top ?? "auto",
  bottom: pos.bottom ?? "auto",
  left: pos.left ?? "auto",
  right: pos.right ?? "auto",
  maxHeight: pos.maxHeight,
  minWidth: pos.minWidth,
});
