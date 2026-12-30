import type { CrossDay } from "./stats";

/*
 * A project's colour in the graphs of My stats (SPEC §15.75): one of eight, the same in a month, in its year and in all time.
 */

/** So many projects of one year have a colour of their own. */
export const SERIES = 8;

/**
 * Which of the eight (0…7) each stitched project has; null: grey, "the rest". A project takes the first one that no earlier
 * project stitched in the same year has, so two share a colour only when no year has both. The years are gone through day by
 * day: logging one more day never changes the colour of others stitched before it. One that comes back in a year where its
 * colour is taken takes another itself; only when none is left for it does the one that took it move.
 */
export function projectColours(days: readonly CrossDay[]): Map<string, number | null> {
  // the first day of each project in each year, in order
  const first = new Map<string, CrossDay>();
  for (const d of days) {
    if (d.stitches <= 0) continue;
    const key = `${d.day.slice(0, 4)} ${d.project.id}`, was = first.get(key);
    if (!was || d.day < was.day) first.set(key, d);
  }
  const order = [...first.values()].sort((a, b) => a.day.localeCompare(b.day) || a.project.created - b.project.created || a.project.id.localeCompare(b.project.id));

  const colour = new Map<string, number | null>(), yearsOf = new Map<string, string[]>(), inYear = new Map<string, string[]>();
  /** Those stitched in a year of this one, so far. */
  const beside = (id: string) => yearsOf.get(id)!.flatMap((y) => inYear.get(y)!).filter((x) => x !== id);
  const free = (id: string): number | null => {
    const taken = new Set(beside(id).map((x) => colour.get(x)));
    for (let c = 0; c < SERIES; c++) if (!taken.has(c)) return c;
    return null;
  };
  for (const { project: { id }, day } of order) {
    const year = day.slice(0, 4), mine = colour.get(id) ?? null;
    yearsOf.set(id, [...(yearsOf.get(id) ?? []), year]);
    inYear.set(year, [...(inYear.get(year) ?? []), id]);
    const holder = mine === null ? undefined : inYear.get(year)!.find((x) => x !== id && colour.get(x) === mine);
    if (mine !== null && !holder) continue;
    const other = free(id);
    if (other === null && holder) {
      const moved = free(holder);
      if (moved !== null) {
        colour.set(holder, moved);
        continue;
      }
    }
    colour.set(id, other);
  }
  return colour;
}
