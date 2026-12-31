"use client";

import { useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Calendar } from "../../kit";
import { Posed, SampleBoard } from "../StateBoard";

/** The board Calendar-states: a month before the last day there is, with a day hovered, focused and chosen. */
export function CalendarExample() {
  const t = useTranslations("common");
  const locale = useLocale();
  const [day, setDay] = useState("2026-10-14");
  // drawn in the browser only: the server's today may be another day
  const here = useSyncExternalStore(() => () => {}, () => true, () => false);
  const month = (testId?: string) => (
    <Calendar value={day} onChange={setDay} max="2026-10-23" locale={locale} testId={testId} texts={{ prev: t("prevMonth"), next: t("nextMonth"), today: t("today") }} />
  );
  return (
    <SampleBoard items={[
      { name: "Chosen 14, the last day 23", draw: month("calendar-live") },
      { name: "Hovered 8", draw: <Posed as={["hover"]} on='[data-day="2026-10-08"]'>{month()}</Posed> },
      { name: "Focused 9", draw: <Posed as={["focus"]} on='[data-day="2026-10-09"]'>{month()}</Posed> },
      { name: "Today", draw: here && <Calendar value="" onChange={() => {}} locale={locale} texts={{ prev: t("prevMonth"), next: t("nextMonth"), today: t("today") }} /> },
    ]} />
  );
}
