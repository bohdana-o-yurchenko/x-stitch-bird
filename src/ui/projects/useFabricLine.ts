"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Fabric } from "@/core/fabrics/fabrics";
import { canBeOverTwo, fabricFromPiece, fits, piecesFor, withFabric, type PieceChoices } from "@/core/projects/fabric";
import type { Plan, ProjectPlan } from "@/core/projects/plan";
import type { FabricNeed, Needs, ProjectFabric } from "@/core/projects/projects";
import type { FabricStash, StashItem } from "@/core/stash/stash";
import { fabricById, ownFabrics } from "@/editor/fabrics";
import type { Library } from "@/editor/library";
import { projectsStore, snapshot } from "@/editor/projects";
import { useChange } from "./changes";
import { projectNeeds } from "./needs";

/*
 * A project's fabric, as the page uses it (premobile §5.3): what's chosen, which stash pieces fit, and every way to
 * change it. Each change works the needs out again, writes the fabric with its needs, and says what it did to the floss
 * with Undo. FabricLine.tsx is only layout; a mobile screen takes this hook.
 */

export const fabricOf = (ref: string): Fabric | undefined => fabricById(ref, ownFabrics.peek() ?? []);

/** Floss in all, metres. */
const metresOf = (n: Needs | null) => Math.round((n?.threads.reduce((a, x) => a + x.metres, 0) ?? 0) * 10) / 10;

/** The words for what a need is on: "Any 16 ct fabric", "Wooden blank, 16 ct", or the real fabric's name. */
export function useFabricTitle() {
  const t = useTranslations("projectsPage"), tf = useTranslations("fabric");
  return (n: FabricNeed) => n.name ?? (n.base === "fabric" ? t("anyFabric", { count: n.count }) : t("baseCount", { base: tf(`base_${n.base}`), count: n.count }));
}

/** What the base dialog sets. */
export interface BaseChoice {
  base: "fabric" | "plastic" | "wood";
  count: number;
  /** Absent: the base's own. */
  thickness?: number;
  from: "kit" | "own";
  label?: string;
}

export function useFabricLine({ lib, pp, all, stash, onNotice }: { lib: Library; pp: ProjectPlan; all: Plan; stash: StashItem[]; onNotice: (text: string) => void }) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const titleOf = useFabricTitle();
  const p = pp.project, f = pp.fabric!, n = f.need;
  const [busy, setBusy] = useState(false);
  /** Chosen while a piece of another fabric is on its way for it: asked what to do with that piece. */
  const [asking, setAsking] = useState<ProjectFabric | null>(null);
  /** A piece of linen or evenweave of another fabric chosen: asked over one or over two. */
  const [over, setOver] = useState<{ piece: FabricStash; fabric: Fabric } | null>(null);

  // the piece chosen: booked — or only chosen (a wished-for project books nothing), unless another project has it
  const chosen = f.piece ?? (p.fabric.piece && !all.pieces.has(p.fabric.piece) ? stash.find((x): x is FabricStash => x.id === p.fabric.piece && x.what === "fabric") : undefined) ?? null;
  const found = piecesFor(p, n, stash, fabricOf, all.pieces);
  // the one chosen is always among them, whatever it is
  const choices: PieceChoices = chosen && ![...found.same, ...found.sameCount, ...found.other].some((x) => x.id === chosen.id)
    ? (chosen.ref === (p.fabric.ref ?? n.ref) ? { ...found, same: [chosen, ...found.same] } : { ...found, other: [chosen, ...found.other] })
    : found;
  const free = found.same.length + found.sameCount.length + found.other.length;

  /** The fabric `choice` makes of the project's, whose source follows from what's chosen. */
  const asFabric = (choice: Partial<ProjectFabric>): ProjectFabric => {
    const from = choice.from ?? (choice.base ? (p.fabric.base && p.fabric.from !== "stash" ? p.fabric.from : "kit") : p.fabric.from === "own" ? "kit" : p.fabric.from);
    return { ...choice, from };
  };

  /** Works the needs out on `next`, writes it, and says what it did: floss before → after, with Undo. */
  const apply = async (next: ProjectFabric, keepPiece = false) => {
    setBusy(true);
    const needs = await projectNeeds(lib, p, next).catch(() => null);
    setBusy(false);
    if (!needs) return onNotice(t("needsFailed"));
    // a piece that doesn't fit any more is let go; the one of its own fabric stays while it's big enough
    const keep = !!chosen && next.from === "stash" && (keepPiece || (chosen.ref === needs.fabric.ref && fits(needs.fabric, chosen)));
    const fabric: ProjectFabric = { ...next, piece: next.piece ?? (keep ? chosen!.id : undefined) };
    const before = metresOf(p.needs), after = metresOf(needs), name = titleOf(needs.fabric);
    await run(async () => {
      const undo = snapshot({ projects: [p.id] });
      const ok = await projectsStore.update(p.id, (q) => ({ ...withFabric(q, fabric), needs, ...(q.needsAt ? { needsAt: q.needsAt } : {}) }));
      return ok ? undo : null;
    }, () => (before || after ? t("nowOn", { name, from: before, to: after }) : t("nowOnPlain", { name })));
  };

  /** Another fabric, count or base (none: as the pattern says). */
  const choose = (choice: Partial<ProjectFabric> | undefined) => {
    // (the piece is kept or let go by what's chosen — see `apply`)
    const { piece: _, ...rest } = choice ?? {};
    void _;
    const next = asFabric(rest);
    if (chosen?.ordered && chosen.ref !== next.ref) return setAsking(next);
    return apply(next);
  };

  /** A stash piece (none: no piece): its fabric becomes the project's; another fabric of linen or evenweave asks how it's stitched. */
  const pick = async (id: string) => {
    const piece = stash.find((x): x is FabricStash => x.id === id && x.what === "fabric");
    if (!piece) return void (await projectsStore.update(p.id, (q) => ({ ...q, fabric: { ...q.fabric, piece: undefined } })));
    const fabric = fabricOf(piece.ref);
    if (fabric && piece.ref !== (p.fabric.ref ?? n.ref) && canBeOverTwo(fabric)) return setOver({ piece, fabric });
    // of its own fabric: as stitched now (over two stays over two)
    return apply(fabricFromPiece(piece, fabric, !!fabric && p.fabric.count === fabric.count / 2 && canBeOverTwo(fabric), p.fabric));
  };
  const pickOver = (overTwo: boolean) => {
    if (!over) return;
    setOver(null);
    return apply(fabricFromPiece(over.piece, over.fabric, overTwo, p.fabric));
  };

  /** The base dialog's choice. */
  const setBase = (b: BaseChoice) => {
    if (b.base === "fabric") {
      // fabric again: as it was when nothing changed but the count
      const same = b.count === n.count && n.ref && n.base === "fabric" && b.thickness === undefined;
      return choose(same ? p.fabric : { count: b.count, ...(b.thickness !== undefined ? { thickness: b.thickness } : {}) });
    }
    return choose({ from: b.from, base: b.base, count: b.count, ...(b.thickness !== undefined ? { thickness: b.thickness } : {}), ...(b.from === "own" && b.label?.trim() ? { label: b.label.trim() } : {}) });
  };

  return {
    p, f, n, chosen, choices, free, busy,
    asking, over,
    choose, pick, pickOver, setBase,
    reset: () => choose(undefined),
    /** The question about a piece on its way: leave it free, or keep it. */
    answer: (keepPiece: boolean) => {
      const next = asking;
      setAsking(null);
      return next ? apply(next, keepPiece) : undefined;
    },
    dismiss: () => {
      setAsking(null);
      setOver(null);
    },
  };
}
