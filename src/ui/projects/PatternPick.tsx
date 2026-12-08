"use client";

import { useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Tile, usePreview } from "../common/Tiles";
import { CoverageChip } from "../stash/CoverageChip";
import type { Coverage } from "../stash/useCoverage";

/** One of my patterns to pick (New project, Link a pattern): My patterns' card; a double click picks and goes on. */
export function PatternPick({ lib, p, picked, onPick, onOpen, coverage }: { lib: Library; p: PatternSummary; picked: boolean; onPick: () => void; onOpen: () => void; coverage?: Coverage }) {
  const t = useTranslations("home");
  const src = usePreview(lib, p);
  return (
    <div onDoubleClick={onOpen}>
      <Tile onPick={onPick} picked={picked} src={src} overlay={t("size", { w: p.w, h: p.h })} title={p.name} label={p.name} sub={<>{t("size", { w: p.w, h: p.h })}{coverage && <CoverageChip c={coverage} />}</>} testId="pick-pattern" />
    </div>
  );
}
