import type { DotKind } from "../stash/coverage";
import type { Line, ProjectPlan } from "./plan";

/*
 * How ready a project's materials are (tables redesign): a colour's state, the strip's counts, the gallery card's dot.
 * Pure, from the queue's plan.
 */

/** One part of a colour's state in a project: its dot, what it says, and how much (0: none to say). */
export interface StatePart {
  dot: DotKind;
  is: "stash" | "coming" | "pinned" | "short" | "wouldLack" | "wouldHave";
  n: number;
}

/** A colour's state, part by part (nothing for one the kit covers whole). */
export function lineState(l: Pick<Line<unknown>, "want" | "would" | "short" | "fromStash" | "coming" | "pinned">): StatePart[] {
  if (l.want <= 0) return [];
  if (l.would) return [l.short > 0 ? { dot: "free", is: "wouldLack", n: l.short } : { dot: "free", is: "wouldHave", n: 0 }];
  const out: StatePart[] = [];
  if (l.fromStash > 0) out.push({ dot: "ok", is: "stash", n: l.fromStash });
  if (l.coming > 0) out.push({ dot: "way", is: "coming", n: l.coming });
  if (l.pinned > 0) out.push({ dot: "way", is: "pinned", n: l.pinned });
  if (l.short > 0) out.push({ dot: "miss", is: "short", n: l.short });
  return out;
}

export interface Readiness {
  ready: number;
  /** Covered once what's on its way arrives. */
  coming: number;
  short: number;
  total: number;
}

/**
 * Floss, beads, fabric and what to get (a frame, a charm) together: each is short, else on its way, else ready. A base
 * got for this project alone is its fabric's row: counted there, once.
 */
export function readiness(p: Pick<ProjectPlan, "project" | "threads" | "beads" | "fabric" | "extras">): Readiness {
  let ready = 0, coming = 0, short = 0;
  for (const l of [...p.threads, ...p.beads]) {
    if (l.short > 0) short++;
    else if (l.coming > 0) coming++;
    else ready++;
  }
  const f = p.fabric;
  if (f) {
    if (f.short) {
      if (f.source === "own" && p.project.fabric.state === "ordered") coming++;
      else short++;
    } else if (f.piece?.ordered) coming++;
    else ready++;
  }
  for (const e of p.extras) {
    if (e.kind === "base" && f) continue;
    if (e.state === "get") short++;
    else if (e.state === "ordered") coming++;
    else ready++;
  }
  return { ready, coming, short, total: ready + coming + short };
}

/** A project card's dot: all there, N lacking; a wished-for one only would (faint). */
export const needsDot = (wish: boolean, lacks: number): { kind: DotKind; count: number } => ({ kind: wish ? "free" : lacks ? "miss" : "ok", count: lacks });
