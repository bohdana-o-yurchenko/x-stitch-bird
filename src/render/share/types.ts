/* What a picture to share is made of (SPEC §15.76). */

import type { Project } from "../../core/projects/projects";
import type { MonthStats, YearStats } from "../../core/projects/stats";

export const SIZES = { story: [1080, 1920], square: [1080, 1080] } as const;
export type ShareSize = keyof typeof SIZES;

/** What is drawn: a year (or all time), a month, or a project's progress. */
export type ShareDrawData =
  | { kind: "year"; stats: YearStats; year: number | null }
  | { kind: "month"; stats: MonthStats }
  | {
      kind: "project"; project: Project; done: number; total: number | null; share: number | null; forecast: string | null; days: number;
      /** The logged days, in order: crosses done by the end of each. */
      history: { day: string; total: number }[];
      /** The most crosses in one day. */
      best: number;
    };

/** Which parts are ticked. */
export type ShareParts = Record<string, boolean>;

export interface Pic {
  b: ImageBitmap;
  /** A photo fills its frame; a pattern's preview sits inside it, its cells sharp. */
  photo: boolean;
  /** Whose picture it is (the month's calendar finds a day's project by it). */
  id?: string;
}

export interface ShareColours {
  paper: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
}

export interface ShareFonts {
  sans: string;
  serif: string;
}

/** A part of the picture: its height at a width, and how to draw it from a top. */
export interface Block {
  h: number;
  draw: (y: number) => void;
  /** The part it shows (to tell the dialog when it's left out). */
  part?: string;
  /** A smaller version, when this one doesn't fit (one row of pictures instead of two). */
  alt?: Block;
}

/** The picture's words, ready to draw. */
export interface ShareTexts {
  title: string;
  crossesLabel: string;
  finishedLabel: (n: number) => string;
  daysLabel: (n: number) => string;
  streakLabel: (n: number) => string;
  paceLabel: string;
  picturesLabel: string;
  coloursLabel: string;
  inProgress: string;
  finishedTitle: string;
  crossesWord: (n: number) => string;
  doneOf: string;
  forecast: string | null;
  monthsLabel: string;
  historyLine: string;
  /** A finished project: how long it took and from when to when; and its best day, alone. */
  datesLine: string | null;
  bestLine: string;
  date: string;
  /** "Jan" … for a month "2026-01". */
  month: (m: string) => string;
  bestLabel: string;
  /** Today, "YYYY-MM-DD": the month's days after it are faint. */
  today: string;
  /** A day "2026-03-14", short (with its year when asked). */
  day: (d: string, year?: boolean) => string;
  brand: string;
  footer: string;
  /** A number as the page's language writes it. */
  n: (v: number) => string;
  /** A share (0…1) as a percent. */
  percent: (share: number) => string;
  /** A month picture's calendar: the weekdays' names, and the days in their places (`null` before the 1st). */
  calendar: { weekdays: string[]; cells: (string | null)[] } | null;
}
