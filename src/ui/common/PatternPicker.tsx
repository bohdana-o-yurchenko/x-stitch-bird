"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { SearchField } from "./SearchField";
import { CoverageChip } from "../stash/CoverageChip";
import type { Coverage } from "../stash/useCoverage";
import { frame } from "./pageFrame";
import { Tile, usePreview } from "./Tiles";
import { cx } from "./widgets";
import s from "./patternPicker.module.css";

/**
 * One of my patterns to pick (New project, Link a pattern): My patterns' cards, a double click picks and goes on. With
 * `onQuery` a search over them, `tools` beside it.
 */
export function PatternPicker({ lib, items, query, onQuery, picked, onPick, onOpen, coverage, tools, empty, testId }: {
  lib: Library;
  /** What's shown, already searched and sorted. */
  items: readonly PatternSummary[];
  query?: string;
  onQuery?: (v: string) => void;
  picked: PatternSummary | null;
  onPick: (p: PatternSummary) => void;
  onOpen: (p: PatternSummary) => void;
  /** How much of each is in the stash. */
  coverage?: ReadonlyMap<string, Coverage> | null;
  tools?: ReactNode;
  /** Said when nothing is shown. */
  empty?: ReactNode;
  testId?: string;
}) {
  const tc = useTranslations("common");
  return (
    <>
      {onQuery && (
        <div className={s.pickBar}>
          <SearchField label={tc("searchFor.designs")} className={s.pickSearch} autoFocus value={query ?? ""} onChange={(v) => onQuery(v)} />
          {tools}
        </div>
      )}
      <div className={cx(frame.grid, s.pickGrid)} data-testid={testId}>
        {items.map((p) => <Pick key={p.id} lib={lib} p={p} coverage={coverage?.get(p.id)} picked={picked?.id === p.id} onPick={() => onPick(p)} onOpen={() => onOpen(p)} />)}
      </div>
      {!items.length && empty}
    </>
  );
}

/**
 * One pattern's card. Its size is on the picture (hover); the line under it holds only the coverage, kept while that
 * comes so no tile grows.
 */
function Pick({ lib, p, picked, onPick, onOpen, coverage }: { lib: Library; p: PatternSummary; picked: boolean; onPick: () => void; onOpen: () => void; coverage?: Coverage }) {
  const t = useTranslations("home");
  const src = usePreview(lib, p);
  return (
    <div onDoubleClick={onOpen}>
      <Tile onPick={onPick} picked={picked} src={src} overlay={t("size", { w: p.w, h: p.h })} title={p.name} label={p.name} sub={coverage?.all ? <CoverageChip c={coverage} /> : <span aria-hidden>{"\u00a0"}</span>} testId="pick-pattern" />
    </div>
  );
}
