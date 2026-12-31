import { formatDate, weekStart } from "../kit";

const DAY = 86_400_000;

/** "December" of a month "2026-12", as the language says it on its own (uk "грудень"). */
export function monthName(month: string, locale: string) {
  return formatDate(month.slice(0, 7), "monthName", locale);
}

/** Its first three letters, under a bar of a graph: "Dec", "гру". */
export const monthLetters = (month: string, locale: string) => monthName(month, locale).slice(0, 3);

/** The month's weeks, for the calendar of a picture to share: the days in their places, `null` before the 1st (Monday or Sunday first, as the language has it). */
export function monthWeeks(month: string, locale: string): { weekdays: string[]; cells: (string | null)[] } {
  const first = weekStart(locale);
  const start = Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 1, 1);
  const count = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7), 0)).getUTCDate();
  const lead = (new Date(start).getUTCDay() - first + 7) % 7;
  // 4 Jan 1970 was a Sunday
  const weekdays = Array.from({ length: 7 }, (_, i) => formatDate(new Date((3 + ((first + i) % 7)) * DAY).toISOString().slice(0, 10), "weekdayShort", locale));
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => new Date(start + i * DAY).toISOString().slice(0, 10))];
  return { weekdays, cells };
}
