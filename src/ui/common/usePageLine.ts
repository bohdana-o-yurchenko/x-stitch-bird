"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { calm, DUR, lookAt, moveFrom, play, useGlide } from "../kit";

/** A page that doesn't come (the way there was refused): the line goes back. */
const GIVE_UP_MS = 8000;

/**
 * The line under the bar's page: it is pulled to the one pressed at the press, before the page is there. On ⇅ (`onSwitch`) it goes
 * along to the other role's page (`home`, where this page isn't of that role); the pages both roles have find their places, the new ones
 * come when there is room.
 */
export function usePageLine(current: string | null) {
  const nav = useRef<HTMLElement>(null), word = useRef<HTMLSpanElement>(null);
  const [going, setGoing] = useState<{ to: string; from: string | null } | null>(null);
  // the page has come, or another one has
  if (going && going.from !== current) setGoing(null);
  useEffect(() => {
    if (!going) return;
    const timer = setTimeout(() => setGoing(null), GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [going]);
  const was = useRef<ReturnType<typeof lookAt> | null>(null);
  // before the line: it is drawn on a word that is still on its way
  useLayoutEffect(() => {
    if (was.current && nav.current) moveFrom(was.current, nav.current, "words");
    was.current = null;
  });
  useGlide(nav, { chosen: "[data-on]" });
  return {
    nav,
    /** The role's word: its width goes to the other one's, and ⇅ with it. */
    word,
    on: going?.to ?? current,
    onPress: (id: string) => (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      setGoing(id === current ? null : { to: id, from: current });
    },
    swap: (onSwitch: () => void, home?: string) => {
      was.current = nav.current && !calm() ? lookAt(nav.current) : null;
      const before = word.current?.offsetWidth;
      flushSync(() => {
        if (home) setGoing({ to: home, from: current });
        onSwitch();
      });
      const el = word.current;
      if (el && before && !calm()) {
        el.getAnimations().forEach((a) => a.cancel());
        play(el, [{ width: `${before}px` }, { width: `${el.offsetWidth}px` }], DUR.base);
      }
    },
  };
}
