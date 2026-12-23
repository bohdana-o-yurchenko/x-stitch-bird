/* A new project from what was answered (SPEC §15.71, §15.81): its record, what was typed it needs, when it may be made. */

import { today } from "./progress";
import type { ImportedProgress } from "./progressFiles";
import { emptyNeeds, isStarted, newProject, type Category, type Needs, type Project, type Source, type Status } from "./projects";

export interface NewProjectAnswers {
  /** The design it's made from; none for a file, a kit or a paper chart. */
  patternId?: string;
  /** The name typed; blank: `fallbackName`. */
  name: string;
  /** The design's or the file's own name. */
  fallbackName?: string;
  sources: Record<Category, Source>;
  status: Status;
  maker: string;
  /** Without a design or a file: the kit's photo and the crosses typed. */
  manual: boolean;
  image: string | null;
  stitches: string;
  /** Started, without a progress file: the day it was, and the day it was finished. */
  from: string;
  to: string;
  imported: ImportedProgress | null;
}

/** The project of these answers, at `now`; its name is "" when there's none to give it. */
export function projectFrom(a: NewProjectAnswers, now: number = Date.now()): Project {
  const crosses = Math.round(Number(a.stitches.replace(/\s/g, "")));
  const { sources, status, imported } = a, day = today(new Date(now));
  // planned: into the queue, at its end (a rank after everyone's: made now, later than any made before)
  const p: Project = { ...newProject(a.patternId, (a.name.trim() || a.fallbackName || "").trim(), now), sources: { floss: sources.floss, beads: sources.beads }, fabric: { from: sources.fabric }, status, ...(status !== "wish" ? { rank: now } : {}), ...(a.manual && crosses > 0 ? { stitches: crosses } : {}), ...(a.maker.trim() ? { maker: a.maker.trim() } : {}), ...(a.manual && a.image ? { image: a.image } : {}) };
  if (isStarted(status)) {
    // its days: from the progress file (the first and the last stitched), else as given (stitching: from today)
    const first = imported ? imported.days[0]?.day : a.from || (status === "done" ? undefined : day);
    const last = imported ? imported.days[imported.days.length - 1]?.day : status === "done" ? a.to || day : status === "paused" ? day : undefined;
    const at = (d: string) => new Date(`${d}T12:00:00`).getTime();
    if (first) p.started = at(first);
    if (status === "done") p.finished = at(last ?? day);
    p.events = [...(first ? [{ day: first, status: "active" as const }] : []), ...(last && status !== "active" ? [{ day: last, status }] : [])];
  }
  return p;
}

/**
 * Without a design: what's typed, of what comes from the stash; the kit brings the rest (the fabric's count as a
 * progress file says it).
 */
export function typedNeeds(needs: Needs, sources: Record<Category, Source>, count?: number): Needs {
  return {
    ...needs,
    threads: sources.floss === "stash" ? needs.threads : [],
    beads: sources.beads === "stash" ? needs.beads : [],
    fabric: sources.fabric === "stash" ? needs.fabric : { ...emptyNeeds().fabric, count: count ?? needs.fabric.count },
  };
}

/** The dates hold: finished says when, and not before it was started (a progress file has its own days). */
export function datesOk(status: Status, imported: boolean, from: string, to: string): boolean {
  return !isStarted(status) || imported || ((status !== "done" || !!to) && (!from || !to || status !== "done" || from <= to));
}
