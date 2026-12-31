/** Where the things a tour or a tip points at are on screen now, each with `pad` pixels around it. */
export type Box = { x: number; y: number; w: number; h: number };

export function boxesOf(selector: string, pad: number): Box[] {
  return [...document.querySelectorAll<HTMLElement>(selector)].flatMap((el) => {
    const r = el.getBoundingClientRect();
    return r.width && r.height ? [{ x: r.left - pad, y: r.top - pad, w: r.width + 2 * pad, h: r.height + 2 * pad }] : [];
  });
}

/** The boxes of the `data-guide` targets named; a name with "[" in it is a selector itself (the pages' tours). */
export const targetBoxes = (names: string[], pad: number) => names.flatMap((n) => boxesOf(n.includes("[") ? n : `[data-guide="${n}"]`, pad));
