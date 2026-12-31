/*
 * What scrolls on a list's page (common/ListPage): the list alone, under its head; in a window under 920 px the whole page,
 * under the strip of names. Which of them is asked each time: a window changes its width.
 */

/** The list's own box; null: the page has none (it scrolls whole). */
export const listBox = () => document.querySelector<HTMLElement>("[data-list-scroller]");
/** The pages' frame (home/PagesShell, mobile/MobileShell). */
const pageBox = () => document.querySelector<HTMLElement>("[data-page-scroller]");
const itself = (box: HTMLElement) => /auto|scroll/.test(getComputedStyle(box).overflowY);

/** What scrolls the list now. */
export function listScroller(): HTMLElement | null {
  const box = listBox();
  return box && itself(box) ? box : pageBox();
}

/** Where the list is seen, in the window: under its head, or under the strip that stays at the top. */
export function listView(): { top: number; bottom: number; left: number; right: number } | null {
  const scroller = listScroller(), box = listBox();
  if (!scroller || !box) return null;
  const { top, bottom } = scroller.getBoundingClientRect(), { left, right } = box.getBoundingClientRect();
  const strip = scroller === box ? null : scroller.querySelector("[data-list-strip]");
  return { top: strip ? Math.max(top, strip.getBoundingClientRect().bottom) : top, bottom, left, right };
}
