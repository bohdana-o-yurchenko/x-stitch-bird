/* Going through a check's items (SPEC §15.51): how many are left, and which comes next. */
import type { Marks } from "./types";

/** How many of these aren't marked yet. */
export function marksLeft(items: readonly { id: string }[], marks: Marks): number {
  return items.filter((i) => !marks[i.id]).length;
}

/** The next one not marked after `id`, going on from the first after the last; undefined: all are marked. */
export function nextUnmarked<T extends { id: string }>(items: readonly T[], id: string, marks: Marks): T | undefined {
  const at = items.findIndex((i) => i.id === id);
  return [...items.slice(at + 1), ...items.slice(0, at)].find((i) => !marks[i.id]);
}
