"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import { makeColor, type ColorEntry } from "@/core/color/colorEntry";
import type { CustomColor } from "@/core/pattern/types";
import type { Line } from "@/core/projects/plan";
import type { BeadNeed, Project, Source, ThreadNeed } from "@/core/projects/projects";
import { unpin } from "@/editor/orders";
import type { Library } from "@/editor/library";
import type { MenuItem } from "../kit";
import { useChange, useFlash } from "./changes";
import { flipSource, setSub } from "./projectEdits";
import { useOwnColours } from "./useOwnColours";

/** A colour of the catalogue or one's own, by its id. */
const colourOf = (ref: string, own: readonly CustomColor[]): ColorEntry | undefined => {
  const e = libraryColor(ref);
  if (e) return e;
  const c = own.find((x) => x.id === ref);
  return c ? makeColor({ id: c.id, kind: c.kind, brand: c.brand, code: c.code, name: c.name, hex: c.hex, order: 0 }) : undefined;
};

/**
 * A project's floss or beads table without its layout: each colour's ⋯ menu (an extra, a stand-in, back to the
 * pattern's, unpin), its kit ⇄ stash switch, the stand-in dialog's state.
 */
export function useColourTable({ lib, kind, project, onExtra }: { lib: Library; kind: "floss" | "beads"; project: Project; onExtra: (ref: string, now: number) => void }) {
  const t = useTranslations("projectsPage");
  const run = useChange();
  const flash = useFlash();
  const own = useOwnColours(lib);
  const [subFor, setSubFor] = useState<ThreadNeed | BeadNeed | null>(null);
  return {
    own, flash, subFor,
    closeSub: () => setSubFor(null),
    /** Another colour of the stash stands in, or none (back to the pattern's). */
    pickSub: (to: string | null) => subFor && setSub(project.id, subFor.ref, to),
    flip: (ref: string, now: Source) => flipSource(project.id, kind, ref, now),
    labelOf: (ref: string) => {
      const e = colourOf(ref, own);
      return e ? `${e.brand} ${e.code}` : ref;
    },
    rowActions: (l: Line<ThreadNeed | BeadNeed>): MenuItem[] => {
      const n = l.need;
      return [
        ...(l.source === "kit" && !l.sub ? [{ label: l.want ? t("changeExtra") : t("addExtra"), onClick: () => onExtra(n.ref, l.want) }] : []),
        // any colour, the pattern's own (an organizer's number, one's own) too: another from the stash
        { label: t("subWith"), onClick: () => setSubFor(n) },
        ...(l.sub ? [{ label: t("subBack", { colour: `${n.brand} ${n.code}` }), onClick: () => setSub(project.id, n.ref, null) }] : []),
        ...(l.pinned > 0 ? [{ label: t("unpin"), onClick: () => void run(() => unpin(project.id, n.ref)) }] : []),
      ];
    },
  };
}
