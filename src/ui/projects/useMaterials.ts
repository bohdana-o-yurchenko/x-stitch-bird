"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Line, ProjectPlan } from "@/core/projects/plan";
import type { BeadNeed, Category, Needs, Source, ThreadNeed } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import { saveNeeds, setExtra, setSource, takeFromStash } from "./projectEdits";
import { useOwnColours } from "./useOwnColours";

/** A project's materials without their layout: which dialog is open and what each saves (the edits are in projectEdits). */
export function useMaterials(lib: Library, pp: ProjectPlan) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  const [editing, setEditing] = useState(false);
  const [extraFor, setExtraFor] = useState<{ ref: string; kind: "floss" | "beads"; now: number } | null>(null);
  const [taking, setTaking] = useState<"floss" | "beads" | null>(null);
  const own = useOwnColours(lib);
  return {
    own, editing, setEditing, extraFor, setExtraFor, taking, setTaking,
    summary: (lines: Line<ThreadNeed | BeadNeed>[]) => {
      const fromStash = lines.filter((l) => l.source === "stash").length, short = lines.filter((l) => l.short).length;
      return [t("coloursN", { n: lines.length }), fromStash ? t("fromStashN", { n: fromStash }) : null, short ? t("lacksN", { n: short }) : null].filter(Boolean).join(" · ");
    },
    setSource: (c: Category, v: Source | "own") => setSource(pp, c, v),
    saveNeeds: (needs: Needs) => saveNeeds(p.id, needs),
    take: (kind: "floss" | "beads", found: (ThreadNeed | BeadNeed)[]) => takeFromStash(p.id, kind, found),
    saveExtra: (ref: string, n: number) => setExtra(p.id, ref, n),
  };
}
