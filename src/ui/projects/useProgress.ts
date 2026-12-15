"use client";

import { useEffect, useSyncExternalStore } from "react";
import { daysLeft, DEFAULT_PACE, forecast as forecastOf, history, pace as paceOf, pausedSpans, today, totalOf, usualPace } from "@/core/projects/progress";
import type { Project } from "@/core/projects/projects";
import { progressStore, type ProgressState } from "@/editor/progress";
import { useAccountUser } from "../account/useAccountUser";
import { useRole } from "../account/useRole";
import { formatNumber } from "../kit";

/*
 * A project's progress as numbers (SPEC §15.74), without a layout: every project's logged days, one's usual pace, what
 * is left and when it'd be done. The laptop's cards and the phone's screens both use these (mobile plan 3.2).
 */

const NONE: ProgressState = { byProject: null, failed: false };

/** Every project's logged days (stitching's — SPEC §15.79). */
export function useProgress(): ProgressState {
  const level = useRole("stitch");
  // the person signed in — or, before the session is known or offline, the one here last time (W1)
  const account = useAccountUser();
  const user = level === "none" ? null : account;
  useEffect(() => progressStore.load(user), [user]);
  const st = useSyncExternalStore(progressStore.subscribe, progressStore.get, () => NONE);
  return user ? st : NONE;
}

/** The days are in (or there are none to wait for: signed out). */
export function useProgressReady(): boolean {
  const level = useRole("stitch");
  const account = useAccountUser();
  const { byProject } = useProgress();
  return level === "none" || !account || !!byProject;
}

/** One's usual pace over all projects (B53); null until the days are in, or with too little to go on. */
export function useUsualPace(): number | null {
  const { byProject } = useProgress();
  return byProject ? usualPace(byProject.values(), today()) : null;
}

/**
 * Without a forecast (not started, paused, too little logged): days of stitching left (B53) — at the project's own
 * pace when it has one, else one's usual, else DEFAULT_PACE. Null when the total isn't known or nothing's left.
 */
export function useGuess(p: Project, g: ReturnType<typeof useProgressOf>): { days: number; perDay: number; why: "own" | "usual" | "first" } | null {
  const usual = useUsualPace();
  if (g.forecast || p.status === "done" || !g.total || g.left <= 0) return null;
  const own = g.pace.recent || g.pace.overall;
  const [perDay, why] = own ? [own, "own" as const] : usual ? [usual, "usual" as const] : [DEFAULT_PACE, "first" as const];
  return { days: daysLeft(g.left, perDay), perDay: Math.round(perDay), why };
}

/** Everything worked out from a project's days: the history, the pace, the forecast. */
export function useProgressOf(p: Project) {
  const { byProject } = useProgress();
  const entries = byProject?.get(p.id) ?? [];
  const total = totalOf(p);
  const days = history(entries, total);
  const until = today();
  const paused = pausedSpans(p.events, until);
  const done = days.length ? days[days.length - 1]!.total : 0;
  const pace = paceOf(days, paused, until);
  const left = total ? Math.max(0, total - done) : 0;
  const fc = p.status === "active" && total ? forecastOf(left, pace, until) : null;
  return { loaded: !!byProject, entries, days, total, done, share: days.length ? days[days.length - 1]!.done : null, pace, left, forecast: fc, paused, until };
}

/** The percent with as many decimals as it takes to show it moving (3 %, 0.3 %, 0.07 %). */
export function percent(share: number, locale: string): string {
  const v = share * 100, digits = v === 0 || v >= 10 ? 0 : v >= 1 ? 1 : v >= 0.1 ? 2 : 3;
  return `${formatNumber(v, locale, { maximumFractionDigits: digits, minimumFractionDigits: v && v < 10 ? Math.min(digits, 1) : 0 })} %`;
}

