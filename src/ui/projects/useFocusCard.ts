"use client";

import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { useProjectPicture } from "./useProjectPicture";
import { useGuess, useProgressOf } from "./useProgress";

/** A project in focus (the top card): its picture, how far it is, and the days left it guesses without a forecast. */
export function useFocusCard(lib: Library, p: Project, pattern: PatternSummary | undefined) {
  const pic = useProjectPicture(lib, p, pattern);
  const g = useProgressOf(p);
  const guess = useGuess(p, g);
  return { pic, g, guessDays: guess ? guess.days : null };
}
