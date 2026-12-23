"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useEditor, useEditorState, useKeyNames } from "../hooks/editor";
import { boxesOf, targetBoxes, type Box } from "../hooks/useTargetBoxes";
import { TOURS, type Step } from "./tours";
import { useFirstTours } from "./useFirstTours";

const PAD = 6, GAP = 18;

/** The tour that's on, if any; also what opens the ones that come by themselves. */
export function useGuide() {
  const ed = useEditor();
  const tour = useEditorState((st) => st.guide);
  useFirstTours(TOURS);
  return { tour, close: () => ed.store.setState({ guide: null }) };
}

/** A tour as it goes: its step, what's highlighted and where the card stands, and the keys that move through it. */
export function useGuideTour(steps: Step[], onClose: () => void) {
  const ed = useEditor();
  const keys = useKeyNames();
  const [i, setI] = useState(0);
  const [boxes, setBoxes] = useState<Box[]>([]);
  /** Open menus stay clear of the shade, so the highlighted option is seen in context. */
  const [menus, setMenus] = useState<Box[]>([]);
  const [card, setCard] = useState<{ left: number; top: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const step = steps[i]!, last = i === steps.length - 1, single = steps.length === 1;

  // hold the menu open where the step points; let go when the guide closes
  useEffect(() => {
    ed.store.setState({ menuReveal: step.reveal ? { menu: step.menu ?? "pattern", path: step.reveal } : null });
  }, [ed, step]);
  useEffect(() => () => ed.store.setState({ menuReveal: null }), [ed]);

  // highlight the step's elements and put the card beside them (menus open at the left, so to their right first)
  useLayoutEffect(() => {
    const place = () => {
      const b = targetBoxes(step.targets, PAD), c = cardRef.current;
      setBoxes(b);
      setMenus(step.reveal ? boxesOf("[role=menu]", 0) : []);
      if (!c) return;
      const W = window.innerWidth, H = window.innerHeight, cw = c.offsetWidth, ch = c.offsetHeight;
      if (!b.length) return setCard({ left: (W - cw) / 2, top: (H - ch) / 2 });
      const top = Math.min(...b.map((r) => r.y)), bottom = Math.max(...b.map((r) => r.y + r.h));
      const left = Math.min(...b.map((r) => r.x)), right = Math.max(...b.map((r) => r.x + r.w));
      const clampX = (x: number) => Math.max(8, Math.min(W - cw - 8, x)), clampY = (y: number) => Math.max(8, Math.min(H - ch - 8, y));
      const options = [
        right + GAP + cw <= W - 8 && { left: right + GAP, top: clampY(top) },
        bottom + GAP + ch <= H - 8 && { left: clampX(left), top: bottom + GAP },
        top - GAP - ch >= 8 && { left: clampX(left), top: top - GAP - ch },
        left - GAP - cw >= 8 && { left: left - GAP - cw, top: clampY(top) },
      ];
      const order = step.reveal ? [0, 3, 1, 2] : [1, 2, 0, 3];
      setCard(order.map((n) => options[n]).find(Boolean) || { left: (W - cw) / 2, top: (H - ch) / 2 });
    };
    // menus and submenus open a frame or two later
    place();
    const raf = requestAnimationFrame(place), t1 = setTimeout(place, 120), t2 = setTimeout(place, 300);
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("resize", place);
    };
  }, [step]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if ((e.key === "ArrowRight" || e.key === "Enter") && last) onClose();
      else if (e.key === "ArrowRight" || e.key === "Enter") setI((n) => n + 1);
      else if (e.key === "ArrowLeft") setI((n) => Math.max(0, n - 1));
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [last, onClose]);

  return {
    step, i, total: steps.length, last, single, intro: steps === TOURS.intro, keys, boxes, menus, card, cardRef, onClose,
    back: () => setI(i - 1),
    next: () => (last ? onClose() : setI(i + 1)),
  };
}

export type GuideTourVM = ReturnType<typeof useGuideTour>;
