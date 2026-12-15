"use client";

import { daysLeft, DEFAULT_PACE, totalOf } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { useProgressReady, useUsualPace } from "./useProgress";

/**
 * A project's page, under its picture: all its crosses and how long they'd take at one's usual pace (all projects, the
 * last 12 weeks; DEFAULT_PACE without enough days). Null without a total; `days` null while the days load.
 */
export function useStitchesPlan(p: Project): { days: number; perDay: number; why: "usual" | "first" } | { days: null } | null {
  const ready = useProgressReady();
  const usual = useUsualPace();
  const total = totalOf(p);
  if (!total) return null;
  const perDay = usual ?? DEFAULT_PACE;
  return ready ? { days: daysLeft(total, perDay), perDay: Math.round(perDay), why: usual ? "usual" : "first" } : { days: null };
}
