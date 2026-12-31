"use client";

import { useEffect, useRef } from "react";

/*
 * Android's back button closes what is open on top — a sheet, a drawer, a dialog — before it goes back a page
 * (mobile plan 2.4). An open overlay adds one `history` entry (Next copies its own state into it, so its router takes
 * no notice); back then pops the entry and closes the top overlay. Closing it from the screen takes the entry off
 * again — only while it is still the current one: after a navigation it isn't, and nothing is undone. When another opens
 * at the same moment, it takes that entry over: a late `history.back()` would take the new one's away.
 */

interface Entry {
  close: () => void;
  /** Back closed it (its history entry is already gone). */
  popped: boolean;
  /** This overlay's place in the history, to tell its entry from the page's. */
  mark: number;
}

const stack: Entry[] = [];
let ignore = 0;
/** Closed from the screen: its entry goes at the end of this task, unless the next overlay takes it. */
let leaving: Entry | null = null;
/** What waits for that (`whenBack`). */
let waiting: (() => void)[] = [];
let mark = 0;
let listening = false;

const overlayNow = () => (window.history.state as { overlay?: number } | null)?.overlay;

function onPop() {
  // our own `history.back()` after an overlay closed from the screen
  if (ignore > 0) {
    ignore--;
    goOn();
    return;
  }
  const top = stack.pop();
  if (!top) return;
  top.popped = true;
  top.close();
}

function goOn() {
  const now = waiting;
  waiting = [];
  now.forEach((then) => then());
}

/** An overlay opened: back closes it. Returns what to call when it closes from the screen. */
export function pushOverlay(close: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  if (!listening) {
    window.addEventListener("popstate", onPop);
    listening = true;
  }
  const entry: Entry = { close, popped: false, mark: ++mark };
  stack.push(entry);
  const left = leaving;
  leaving = null;
  if (left && overlayNow() === left.mark) window.history.replaceState({ overlay: entry.mark }, "");
  else window.history.pushState({ overlay: entry.mark }, "");
  if (left) goOn();
  return () => {
    const at = stack.indexOf(entry);
    if (entry.popped || at < 0) return;
    stack.splice(at, 1);
    // its entry goes — if it is the one we're on (never after a navigation, never under another overlay's)
    if (overlayNow() !== entry.mark) return;
    leaving = entry;
    queueMicrotask(() => {
      if (leaving !== entry) return;
      leaving = null;
      // gone to another page meanwhile
      if (overlayNow() !== entry.mark) return goOn();
      ignore++;
      window.history.back();
    });
  };
}

/** While `open`, Android back closes it (and only it). `onClose` is read as it is when back is pressed. */
export function useBackClose(open: boolean, onClose: () => void) {
  const latest = useRef(onClose);
  useEffect(() => {
    latest.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    return pushOverlay(() => latest.current());
  }, [open]);
}

/**
 * Runs `then` when the history is where the page left it: right away, or — a sheet that has just closed is still taking
 * its entry off — after that. For what goes to another page from a sheet: its new entry must not be the one taken off.
 */
export function whenBack(then: () => void) {
  if (!ignore && !leaving) return then();
  waiting.push(then);
}

/** Tests: forget every overlay. */
export function resetOverlays() {
  stack.length = 0;
  ignore = 0;
  leaving = null;
  waiting = [];
  listening = false;
}
