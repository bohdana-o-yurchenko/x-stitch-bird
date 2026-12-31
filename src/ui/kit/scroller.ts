/** What scrolls it: a box of its own, or the page. */
export const scrollerOf = (el: Element): Element => {
  for (let p: Element | null = el; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p !== document.body && p !== document.documentElement) return p;
  return document.scrollingElement!;
};
