"use client";

import { Calendar, type IsoDay } from "../../kit";
import { choice, definePlay, text } from "./play";

/** A whole date or nothing: half a typed one is not yet a day. */
const day = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? (v as IsoDay) : undefined);
const TEXTS = { uk: { prev: "Попередній місяць", next: "Наступний місяць", today: "Сьогодні" }, en: { prev: "Previous month", next: "Next month", today: "Today" } };

export const CalendarPlay = definePlay({
  height: 380,
  knobs: { value: text("2026-10-14"), min: text(), max: text("2026-10-23"), locale: choice<"uk" | "en">({ uk: 1, en: 1 }, "uk") },
  draw: ({ value, min, max, locale }, set) => (
    <Calendar key={day(value)?.slice(0, 7)} value={day(value) ?? ""} min={day(min)} max={day(max)} locale={locale} texts={TEXTS[locale]} onChange={(next) => set({ value: next })} />
  ),
});
