"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { pageMode, splitRows, type MaterialsFilter } from "@/core/projects/materials";
import { toBuyFor, type Line, type ProjectPlan } from "@/core/projects/plan";
import type { BeadNeed, Category, Needs, Source, ThreadNeed } from "@/core/projects/projects";
import { readiness } from "@/core/projects/readiness";
import type { StashItem } from "@/core/stash/stash";
import type { Library } from "@/editor/library";
import { saveNeeds, setExtra, setSource, sourceIs, takeFromStash } from "@/editor/projectEdits";
import { useChange } from "./changes";
import { useOwnColours } from "./useOwnColours";

/**
 * A project's materials without their layout: how ready they are, All / To buy, which dialog is open and what each
 * saves (the edits are in projectEdits).
 */
export function useMaterials(lib: Library, pp: ProjectPlan, stash: readonly StashItem[]) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  const [editing, setEditing] = useState(false);
  const [extraFor, setExtraFor] = useState<{ ref: string; kind: "floss" | "beads"; now: number } | null>(null);
  const [taking, setTaking] = useState<"floss" | "beads" | null>(null);
  const [filter, setFilter] = useState<MaterialsFilter>("all");
  const own = useOwnColours(lib);
  const run = useChange();
  const mode = pageMode(p.status);
  const r = readiness(pp);
  // stitching with nothing to get: the strip would only say "all ready" — none, and no To buy filter without its chips
  const strip = mode !== "done" && r.total > 0 && !(mode === "stitch" && r.coming + r.short === 0);
  const buying = strip && filter === "buy";
  const toGet = { floss: splitRows(pp.threads, mode, "buy").shown.length, beads: splitRows(pp.beads, mode, "buy").shown.length };
  return {
    own, editing, setEditing, extraFor, setExtraFor, taking, setTaking,
    /** What decides each row's place: another one, and the rows go. */
    places: JSON.stringify([
      [...pp.threads, ...pp.beads].map((l) => [l.need.ref, l.sub, l.source, l.want, l.short, l.coming, l.booked]),
      pp.extras.map((e) => [e.id, e.state]), pp.fabric?.short, pp.fabric?.piece?.id, stash.filter((i) => "ordered" in i && i.ordered).map((i) => i.id),
    ]),
    mode, readiness: r, strip, filter: buying ? filter : ("all" as const), setFilter, buying,
    /** While only what's to buy is shown: whether a part has anything. */
    has: { fabric: !!pp.fabric && (pp.fabric.short || !!pp.fabric.piece?.ordered), floss: toGet.floss > 0, beads: toGet.beads > 0 },
    /** Only what's to buy is shown, and there's nothing. */
    nothing: buying && r.coming + r.short === 0,
    /** What Copy and CSV take. */
    toBuy: buying ? toBuyFor(pp) : null,
    summary: (lines: Line<ThreadNeed | BeadNeed>[]) => {
      const fromStash = lines.filter((l) => l.source === "stash").length, short = lines.filter((l) => l.short).length;
      return [t("coloursN", { n: lines.length }), fromStash ? t("fromStashN", { n: fromStash }) : null, short ? t("lacksN", { n: short }) : null].filter(Boolean).join(" · ");
    },
    /** The whole of a category from the kit or the stash, said with Undo (its colours' own sources come back too). */
    setSource: (c: Category, v: Source | "own") => {
      if (sourceIs(pp, c, v)) return;
      void run(() => setSource(pp, c, v), () => t(v === "kit" ? "sourceKitToast" : v === "stash" ? "sourceStashToast" : "sourceOwnToast", { colour: t(`cat_${c}`) }));
    },
    saveNeeds: (needs: Needs) => saveNeeds(p.id, needs),
    take: (kind: "floss" | "beads", found: (ThreadNeed | BeadNeed)[]) => takeFromStash(p.id, kind, found),
    saveExtra: (ref: string, n: number) => setExtra(p.id, ref, n),
  };
}
