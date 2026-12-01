# Projects: stars, stitches, progress, graphs, stats (plan)

> 2026-12-01. Nothing built. Comes after the queue and orders (`queue-and-orders.md`, `queue-ux.md`). **Q**: open.

## What it adds

1. **★ Star** a project; a quick filter *★ Обрані* on the Projects page.
2. **Crosses** of a project without a pattern, typed (optional). A project with a pattern knows them already.
3. **Progress** while stitching: *how far am I* — in **crosses** (done in total, or *+ today*) or as a percent. On a
   big pattern 300 crosses are under 1 %: crosses are the real unit, the percent follows from them.
4. **Graphs per project**: progress over time, pace, and the **forecast** — when it'll be done.
5. **Graphs over all projects**: stitches a week / month, by project; started and finished.
6. **My stats**: a year of stitching — finished, crosses, colours, fabrics, pace, streaks.

Everything from 3 to 6 comes from one thing: a **progress log** — dated entries of how far a project is. A single
"percent stitched" number can't draw a graph; a log can, and it's tiny (one entry a day at most).

## The model (added to `Project`, all optional — old projects read as before)

```ts
interface Project {
  // … what it has now (status, sources, needs, created, started, finished, …)

  /** ★ (SPEC: a quick filter on the Projects page). */
  starred?: boolean;

  /**
   * Crosses to stitch, for a project without a pattern (typed, optional). With a pattern: from the pattern's own
   * count (full crosses + halves + partials + specials, as Totals counts them) — not stored here.
   */
  stitches?: number;

  /** How far it is, over time: at most one entry a day (a later one that day replaces it), oldest first. */
  progress?: ProgressEntry[];
}

interface ProgressEntry {
  /** The day, as the stitcher's calendar has it ("2026-12-01"). */
  day: string;
  /** Crosses done by then, in total — the main figure whenever the project's total is known (or typed as crosses). */
  stitches?: number;
  /** How much is done, 0…1, unrounded (0.003 on a huge pattern) — always kept, whatever was typed. */
  done: number;
  /** Time stitched that day, minutes (optional — Q2). */
  minutes?: number;
}
```

- **Typing progress** (on the project's page, and from its card's ⋯): *Сьогодні вишито…* in one of three ways (the
  switch remembers your choice):
  - **+ сьогодні** — crosses stitched today (added to the total): *+ 300*;
  - **хрестиків загалом** — how many are done altogether: *12 450*;
  - **%** — for those who count in pages or parts.
  With a known total each converts to the others. Without one: crosses still work (*+ 300*, *12 450 done*) — the
  graphs and pace count crosses; only the % and the finish date need the total (they ask for it: *Скільки хрестиків
  у схемі?*).
- **Shown** as crosses first, the percent after, with as many decimals as it takes to move: *12 450 з 410 000 ·
  3.04 %*; *+300 сьогодні* (*0.07 %*).
- **Done at 100 %** offers *Завершити…* (the Finish dialog); finishing sets 100 % if it wasn't.
- **Derived, never stored**: pace, the forecast (below), days stitched, streaks.

## The forecast

From the log, never typed:
- **Pace**: crosses a day — over the last 4 weeks (recent habits), and over the whole project; days off count
  (a calendar day, not a stitching day), so the date is honest.
- **Finish date**: remaining crosses ÷ pace → *≈ 14 березня 2027*; with a range from the slower and faster of the two
  paces (*між лютим і квітнем*) when they differ.
- **What-if**: *at 500 a day → 3 Jan 2027*; *to finish by 1 June: 1 240 a day* — a small calculator under the graph
  (a target date, or a daily number).
- Too little to go on (under a week, or under 3 entries): no date, *ще замало даних*.
- Paused projects: no date while paused; *Вишиваю* again — the pace counts from the restart.
- All projects: the expected finish of each stitching project on one timeline; *at your pace, the queue is done
  by …* (the queue's projects one after another).

## Graphs (one project)

- **Progress over time**: crosses done by date (the % on the right axis when the total is known), a line with its
  points; ahead of it the forecast to the total, dashed, with its range as a light band, *≈ 12 Feb at this pace*.
- **Stitches a week**: bars.
- Facts under them: started, days stitched, average a day, best day.

## Graphs (all projects)

- **Stitches a month**, stacked by project (the queue's order and colours from each project's picture).
- **Projects**: started and finished by month.
- **In progress now**: each stitching project's % as a bar.

## My stats (a page of its own, per account)

- **A year switch** on top: *‹ 2025 · **2026** · ›* and *Увесь час* — only years that have something in them. Every
  figure and graph below follows it; the URL keeps it (`/stats/2025`), so a year can be bookmarked.
- **What belongs to a year**: crosses by the day they were logged; a project *finished* in it by its finish date;
  *started* by its start date; colours and skeins used by the finish date. A project stitched across New Year counts
  in both years, each for its own crosses.
- **Earlier years before the app**: *Додати завершений проєкт* — a project made already finished, with its start and
  finish dates (and crosses, colours if known), so past years can be filled in. Its crosses count on its finish day.
- *My year in stitching* (sharing) is made for the year shown.

- This year / all time: projects finished, crosses stitched, days stitched, longest streak.
- Colours used most (from finished projects' needs), skeins used, fabrics used (count, maker).
- Pace: average stitches a day, fastest project (crosses ÷ days).
- Built from projects only — nothing new to store.

## Charts in the app

No chart library: drawn as SVG by the app (like the PDFs' pictures), in its palette, light and dark. Built with the
data-visualisation guidance (one colour system, readable in both themes, tooltips on hover).

## Order of work

| Step | What | Effort |
|---|---|---|
| 1 | ★ and the *★ Обрані* filter | XS |
| 2 | Crosses for a project without a pattern; the total shown on every project | S |
| 3 | The progress log: typing it (% / stitches / + today), the bar on cards, 100 % → Finish | S–M |
| 4 | One project's graphs (progress, weeks, pace and finish date) | M |
| 5 | All projects' graphs | M |
| 6 | My stats page | M |

## Decided (2026-12-01)

- Progress in crosses first (+ today, or done altogether); % for those who want it.
- A forecast: pace, finish date with a range, what-if.
- **Time is optional**: off unless you turn it on (*Записувати час* — in the progress form, remembered per account).
  On: a *хвилин* field next to the crosses; stats add *хрестиків за годину*. Off: nothing about time anywhere.
- **Sharing**: yes (below).

## Sharing

Pictures made by the app, to save or send — no links, nothing published, nothing about the account in them but what
the picture shows.
- **My year in stitching** (from My stats): a story-sized (1080 × 1920) and a square (1080 × 1080) picture — the year,
  projects finished with their pictures, crosses, days stitched, the longest streak, the colours used most as a
  row of swatches, the pace; the app's name small at the bottom.
- **A project's progress**: its picture, *12 450 з 410 000 · 3 %*, the progress line, *≈ 14 березня*; and a
  *Завершено!* version when it's finished (picture, crosses, days from start to finish).
- Drawn on a canvas in the app's colours (light, for sharing), the same fonts; *Зберегти* (PNG) and, on a phone,
  *Поділитися* (the system's share sheet).
- Each picture leaves out what you choose (a toggle per line: crosses, dates, pace).

## Order of work (updated)

| Step | What | Effort |
|---|---|---|
| 7 | Sharing: a project's progress / finished picture; *My year in stitching* | M |

