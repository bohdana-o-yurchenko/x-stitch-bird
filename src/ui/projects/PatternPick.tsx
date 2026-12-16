"use client";

import { useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Tile, usePreview } from "../common/Tiles";
import { CoverageChip } from "../stash/CoverageChip";
import type { Coverage } from "../stash/useCoverage";

/**
 * One of my patterns to pick (New project, Link a pattern): My patterns' card; a double click picks and goes on. Its size
 * is on the picture (hover); the line under it holds only the coverage, kept while that comes so no tile grows.
 */
export function PatternPick({ lib, p, picked, onPick, onOpen, coverage }: { lib: Library; p: PatternSummary; picked: boolean; onPick: () => void; onOpen: () => void; coverage?: Coverage }) {
  const t = useTranslations("home");
  const src = usePreview(lib, p);
  return (
    <div onDoubleClick={onOpen}>
      <Tile onPick={onPick} picked={picked} src={src} overlay={t("size", { w: p.w, h: p.h })} title={p.name} label={p.name} sub={coverage?.all ? <CoverageChip c={coverage} /> : <span aria-hidden>{"\u00a0"}</span>} testId="pick-pattern" />
    </div>
  );
}
