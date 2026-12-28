import type { ShareData } from "./Share";

/** The parts that can be shown, in their order, and those there's nothing for yet (with why). */
export function partsOf(d: ShareData): { keys: string[]; missing: Record<string, string> } {
  if (d.kind === "year") {
    const months = d.stats.months.filter((m) => [...m.byProject.values()].some((v) => v > 0)).length;
    return { keys: ["crosses", "days", "pace", "months", "pictures", "colours", "date"], missing: { ...(months < 2 && { months: "shareNoMonths" }), ...(!d.stats.perDay && { pace: "shareNoPace" }), ...(!d.stats.colours.length && { colours: "shareNoColours" }), ...(!d.stats.finished.length && { pictures: "shareNoPictures" }) } };
  }
  if (d.kind === "month") return { keys: ["crosses", "days", "calendar", "date"], missing: { ...(!d.stats.daysStitched && { days: "shareNoPace" }) } };
  const done = d.project.status === "done";
  return {
    keys: done ? ["picture", "crosses", "dates", "history", "date"] : ["picture", "crosses", "forecast", "history", "date"],
    missing: { ...(!d.picture && { picture: "shareNoPicture" }), ...(done ? !d.days && { dates: "shareNoDates" } : !d.forecast && { forecast: "shareNoForecast" }), ...(d.history.length < 2 && { history: "shareNoHistory" }) },
  };
}
