import type { GraphBar, GraphSeries } from "../charts/PeriodGraph";

/** The board's November and two years (S4-stats-web-month), for the graph's example and its playground. */
export const WHO: GraphSeries[] = [["hut", "Зимова хатинка", 3], ["tit", "Волове очко", 2], ["fox", "Лисиця", 5], ["owl", "Зимова сова", 6], ["storks", "Лелеки над озером", 4], ["sun", "Соняшник", 1], ["kalyna", "Гілка калини", 0], ["wreath", "Різдвяний вінок", null]]
  .map(([key, name, colour]) => ({ key: key as string, name: name as string, colour: colour as number | null }));
const DAYS: Record<number, Record<string, number>> = { 3: { hut: 120 }, 4: { hut: 80 }, 7: { hut: 160, tit: 100 }, 8: { hut: 140 }, 16: { hut: 60, tit: 60, fox: 40 }, 17: { tit: 60 }, 21: { hut: 60, tit: 40, fox: 40, owl: 20 }, 22: { hut: 60, tit: 40, fox: 40, owl: 20, storks: 20 }, 28: { hut: 60 }, 29: { tit: 40 } };
const WEEK = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];
export const NOVEMBER: GraphBar[] = Array.from({ length: 30 }, (_, i) => {
  const week = WEEK[i % 7]!, weekend = week === "сб" || week === "нд";
  return { key: `d${i + 1}`, label: String(i + 1), small: weekend ? week : undefined, weekend, name: `${i + 1} листопада, ${week}`, values: new Map(Object.entries(DAYS[i + 1] ?? {})), done: i === 27 ? [{ key: "hut", name: "Зимова хатинка" }] : [], href: "/projects" };
});
const MONTHS = ["січ", "лют", "бер", "кві", "тра", "чер", "лип", "сер", "вер", "жов", "лис", "гру"];
const YEAR: Record<string, number>[] = [{ kalyna: 900 }, { kalyna: 1400 }, { kalyna: 1300, sun: 300 }, { kalyna: 700, sun: 800 }, { sun: 1600 }, { sun: 1500 }, { sun: 600, tit: 400 }, { tit: 900 }, { tit: 700, hut: 500 }, { tit: 500, hut: 1360 }, { tit: 340, hut: 740, fox: 120, owl: 40, storks: 20 }, { tit: 374, storks: 3880 }];
/** So many years back from 2026: the last as the board has it, the others the wreath's. */
export const years = (n: number): GraphBar[] => Array.from({ length: n * 12 }, (_, i) => {
  const m = i % 12, last = i >= (n - 1) * 12, year = 2026 - n + 1 + Math.floor(i / 12);
  return { key: `${year}-${m + 1}`, label: MONTHS[m]!, small: n > 1 && !m ? String(year) : undefined, name: `${MONTHS[m]} ${year}`, values: new Map(Object.entries(last ? YEAR[m]! : m === 4 ? {} : { wreath: 600 + ((m * 7 + i) % 9) * 120 })),
    done: last && [3, 6, 10].includes(m) ? [{ key: ["kalyna", "sun", "hut"][[3, 6, 10].indexOf(m)]!, name: "Завершений" }] : [], href: "/projects" };
});
export const inThem = (bars: readonly GraphBar[]) => WHO.filter((w) => bars.some((b) => b.values.has(w.key)));
