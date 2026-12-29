"use client";

/*
 * What has left the page, for the moment it is still seen: the thing itself, out of React's hands, put back where it stood. It
 * can't be pressed, reached or found, and takes no room.
 */

/** Marks of a thing that is there: a picture of it has none (nor may a radio in it take the choice of the real ones). */
const MARKS = ["id", "name", "role", "for", "data-testid", "data-guide", "data-ref", "data-move", "data-row", "data-entry", "data-id", "data-hand", "data-keep"];

export interface Place { parent: Element; next: Node | null; scrolled: [Element, number][] }

/** Where `el` stands, and how far what is in it is scrolled: asked while it is there. */
export function placeOf(el: HTMLElement): Place | null {
  if (!el.parentElement) return null;
  return { parent: el.parentElement, next: el.nextSibling, scrolled: [el, ...el.querySelectorAll("*")].flatMap((x): [Element, number][] => (x.scrollTop ? [[x, x.scrollTop]] : [])) };
}

/** Puts `el` back as a still picture; null: its place is gone too. `pin`: it stood in the flow, there at this box. */
export function still(el: HTMLElement, place: Place, pin?: DOMRect): HTMLElement | null {
  if (!place.parent.isConnected) return null;
  for (const x of [el, ...el.querySelectorAll<HTMLElement>("*")]) for (const m of MARKS) if (x.hasAttribute(m)) x.removeAttribute(m);
  el.inert = true;
  el.setAttribute("aria-hidden", "true");
  el.setAttribute("data-still", "");
  place.parent.insertBefore(el, place.next?.parentNode === place.parent ? place.next : null);
  if (pin) {
    Object.assign(el.style, { position: "absolute", boxSizing: "border-box", margin: "0", left: "0", top: "0", right: "auto", bottom: "auto", width: `${pin.width}px`, height: `${pin.height}px`, pointerEvents: "none" });
    const at = el.getBoundingClientRect();
    Object.assign(el.style, { left: `${pin.left - at.left}px`, top: `${pin.top - at.top}px` });
  }
  for (const [x, top] of place.scrolled) x.scrollTop = top;
  return el;
}
