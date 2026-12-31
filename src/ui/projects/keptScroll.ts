"use client";

import { useEffect, useRef, useState } from "react";
import { type KeyName, session } from "@/core/storageKey";
import { listScroller } from "../hooks/listScroll";

/*
 * The Projects list keeps where it was scrolled (this tab only): back from a project — by the browser's Back or by
 * "← Projects" — it's there again. The list scrolls in its own box (common/ListPage), under 920 px and on touch with the
 * page, in its frame (PagesShell), which goes to the top on each new page; and it is drawn only once the projects have
 * come: so it's done here, once the list (and what's above it) is drawn.
 */

const KEY = "projectsScroll";
const RETURN = "projectsReturn";

const read = (k: KeyName) => {
  try {
    return session.get(k);
  } catch {
    return null;
  }
};
const write = (k: KeyName, v: string | null) => {
  try {
    if (v === null) session.remove(k);
    else session.set(k, v);
  } catch {}
};

/** On a project's page: the list, opened next, goes back to where it was. */
export function useReturnToList() {
  useEffect(() => write(RETURN, "1"), []);
}

/**
 * On the list: remembers the scroll; back from a project, puts it back once `ready` (the list drawn) and `settled`
 * (what's above it — the cards in focus, what's missing — drawn too), or a moment after `ready` at most.
 */
export function useKeptScroll(ready: boolean, settled: boolean) {
  const done = useRef(false);
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    let frame = 0;
    const list = window.location.pathname;
    const save = (e: Event) => {
      // the list's box comes with the list, and a window may change what scrolls: whichever does is asked as it does
      const el = listScroller();
      if (e.target !== (el ?? document)) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        // not once another page is on (the next page's scroll to the top isn't the list's)
        if (window.location.pathname === list) write(KEY, String(Math.round(el ? el.scrollTop : window.scrollY)));
      });
    };
    document.addEventListener("scroll", save, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", save, { capture: true });
    };
  }, []);
  useEffect(() => {
    if (!ready || settled) return;
    const t = setTimeout(() => setWaited(true), 1500);
    return () => clearTimeout(t);
  }, [ready, settled]);
  useEffect(() => {
    if (done.current || !ready || !(settled || waited)) return;
    done.current = true;
    const back = read(RETURN) === "1";
    write(RETURN, null);
    const y = Number(read(KEY));
    // after the frame's own "to the top" for the new page (an effect of the frame, run after the page's)
    if (back && y > 0) requestAnimationFrame(() => (listScroller() ?? document.scrollingElement)?.scrollTo({ top: y, behavior: "instant" }));
  }, [ready, settled, waited]);
}
