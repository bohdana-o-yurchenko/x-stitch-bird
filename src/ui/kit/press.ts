"use client";

/*
 * What was pressed last, and when: a dialog comes out of the button that opened it, a menu goes back into it. A shortcut
 * presses nothing. And whether something is being typed: then nothing travels, what was asked for is simply there.
 */

export interface Press {
  el: HTMLElement;
  /** Where it was: it may be gone by now (a menu's line). */
  box: DOMRect;
  at: number;
}

const PRESSED = "button, a[href], [role=button], [role=option], summary, label, [data-press]";
/** A dialog whose code or data comes a moment later still opens from its button. */
const FRESH_MS = 1200;
const TYPED_MS = 400;

let last: Press | null = null;
let typed = -Infinity;

if (typeof document !== "undefined") {
  // a click is also what Enter and Space on a button give
  document.addEventListener("click", (e) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>(PRESSED) ?? null;
    const box = el?.getBoundingClientRect();
    last = el && box?.width ? { el, box, at: performance.now() } : null;
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") last = null;
  }, true);
  document.addEventListener("input", (e) => {
    if ((e.target as Element).matches("input:not([type=checkbox], [type=radio], [type=range]), textarea")) typed = performance.now();
  }, true);
}

/** The button pressed just now; null: a key did it, or it was long ago. */
export const pressed = (): Press | null => (last && performance.now() - last.at < FRESH_MS ? last : null);
/** Something is being typed: a list that follows it is simply there. */
export const typing = () => performance.now() - typed < TYPED_MS;
