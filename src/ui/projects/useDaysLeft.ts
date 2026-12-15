"use client";

import { daysLeft, totalOf } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { useGuess, useProgressOf } from "./useProgress";

export type DaysLeftAt = { days: number; perDay: number; why: "own" | "usual" | "first" };

/**
 * *≈ N days* (B53) for any project not finished whose crosses are known — started or not: at its forecast's pace,
 * else the guess's. Null: nothing to say; `at` null: the days are still loading (its place is kept).
 */
export function useDaysLeft(p: Project): { at: DaysLeftAt | null } | null {
  const g = useProgressOf(p);
  const guess = useGuess(p, g);
  if (p.status === "done" || !totalOf(p)) return null;
  const own = g.pace.recent || g.pace.overall;
  const at = g.forecast && own ? { days: daysLeft(g.left, own), perDay: Math.round(own), why: "own" as const } : guess;
  if (g.loaded && !at) return null;
  return { at };
}
