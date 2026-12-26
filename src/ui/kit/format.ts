/*
 * Dates and numbers as the app shows them: one place, the same look everywhere (no `toLocaleString` elsewhere — lint).
 * English reads the British way — day before month, 24-hour time: "15 Dec 2026, 17:03"; Ukrainian as it's written:
 * "15 груд. 2026 р., 17:03". Numbers always in the page's language ("12,345" / "12 345"), never the browser's.
 */

/** The language the formats are made in: English as in Britain (plain "en" would be read the US way). */
export const formatLocale = (locale: string) => (locale === "en" || locale.startsWith("en-") ? "en-GB" : locale);

/**
 * - `day` 15 Dec 2026 · `dayLong` 15 December 2026 · `dayShort` 15 Dec · `dayMonth` 15 December
 * - `weekday` Tue, 15 December · `weekdayShort` Tue · `dayFull` Tuesday 15 December 2026
 * - `month` December 2026 · `monthName` December · `monthShort` Dec
 * - `time` 17:03 · `dateTime` 15 Dec 2026, 17:03
 */
export type DateStyle = "day" | "dayLong" | "dayShort" | "dayMonth" | "weekday" | "weekdayShort" | "dayFull" | "month" | "monthName" | "monthShort" | "time" | "dateTime";

const STYLES: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  day: { day: "numeric", month: "short", year: "numeric" },
  dayLong: { day: "numeric", month: "long", year: "numeric" },
  dayShort: { day: "numeric", month: "short" },
  dayMonth: { day: "numeric", month: "long" },
  weekday: { weekday: "short", day: "numeric", month: "long" },
  weekdayShort: { weekday: "short" },
  dayFull: { dateStyle: "full" },
  month: { month: "long", year: "numeric" },
  monthName: { month: "long" },
  monthShort: { month: "short" },
  time: { hour: "2-digit", minute: "2-digit", hourCycle: "h23" },
  dateTime: { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" },
};

/**
 * A date: a calendar day "YYYY-MM-DD" or month "YYYY-MM" (the same day wherever it's read), or a moment — ms or a Date
 * (in this device's time).
 */
export type DateValue = string | number | Date;

export interface DateOptions {
  /**
   * The year: shown or left out (`dayShort`, `weekday`, `dateTime`); `monthShort` with it is "Dec 26". Default: as the
   * style has it.
   */
  year?: boolean;
}

const dateFormats = new Map<string, Intl.DateTimeFormat>();

export function formatDate(value: DateValue, style: DateStyle, locale: string, o: DateOptions = {}): string {
  const calendar = typeof value === "string";
  const key = `${locale}|${style}|${o.year ?? ""}|${calendar}`;
  let f = dateFormats.get(key);
  if (!f) {
    const opts: Intl.DateTimeFormatOptions = { ...STYLES[style] };
    if (o.year === true && style !== "dayFull") opts.year = style === "monthShort" ? "2-digit" : "numeric";
    if (o.year === false) delete opts.year;
    if (calendar) opts.timeZone = "UTC";
    f = new Intl.DateTimeFormat(formatLocale(locale), opts);
    dateFormats.set(key, f);
  }
  return f.format(calendar ? Date.parse(`${value.length === 7 ? `${value}-15` : value.slice(0, 10)}T12:00:00Z`) : value);
}

/** When something happened, short: today only its time ("14:20"), else the day too ("25 Dec, 13:52"), another year with it. */
export function formatMoment(time: number, now: number, locale: string): string {
  if (sameDay(time, now)) return formatDate(time, "time", locale);
  return formatDate(time, "dateTime", locale, { year: new Date(time).getFullYear() !== new Date(now).getFullYear() });
}

/** Two moments on one day, in this device's time. */
export const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

/** "2 hours ago", "yesterday", "in 3 days" — counted from `now`. */
export function formatAgo(time: number, now: number, locale: string): string {
  const rtf = new Intl.RelativeTimeFormat(formatLocale(locale), { numeric: "auto" });
  const s = (time - now) / 1000;
  for (const [unit, size] of [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]] as const)
    if (Math.abs(s) >= size) return rtf.format(Math.round(s / size), unit);
  return rtf.format(0, "minute");
}

const numberFormats = new Map<string, Intl.NumberFormat>();

/** `asIs`: in the page's language itself — money's signs ("$12" in English; British English would write "US$12"). */
function numberFormat(locale: string, o: Intl.NumberFormatOptions = {}, asIs = false): Intl.NumberFormat {
  const key = `${locale}|${asIs}|${JSON.stringify(o)}`;
  let f = numberFormats.get(key);
  if (!f) numberFormats.set(key, (f = new Intl.NumberFormat(asIs ? locale : formatLocale(locale), o)));
  return f;
}

/** A number in the page's language: "12,345" / "12 345", "2.5" / "2,5". */
export const formatNumber = (n: number, locale: string, o?: Intl.NumberFormatOptions): string => numberFormat(locale, o).format(n);

/** An amount of money: whole amounts without cents, else both ("$12", "$12.50"). */
export const formatMoney = (n: number, currency: string, locale: string): string =>
  numberFormat(locale, { style: "currency", currency, minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: Number.isInteger(n) ? 0 : 2 }, true).format(n);

/** A currency's sign as the language writes it ("€", "₴", "$"); its code when it has none. */
export const currencySign = (currency: string, locale: string): string =>
  numberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol" }, true).formatToParts(0).find((x) => x.type === "currency")?.value ?? currency;
