"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { SearchField } from "./SearchField";
import type { Coverage } from "../stash/useCoverage";
import { StateCell } from "./StateCell";
import { Tile, Tiles, usePreview } from "./Tiles";
import s from "./patternPicker.module.css";

/**
 * One of my patterns to pick (New project, Link a pattern): My patterns' cards, a double click picks and goes on. With
 * `onQuery` a search over them, `tools` beside it.
 */
export function PatternPicker({ lib, items, query, onQuery, picked, onPick, onOpen, coverage, tools, empty, loading, testId }: {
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
  /** They are still coming: nothing to search yet (`empty` holds the place). */
  loading?: boolean;
  testId?: string;
}) {
  const tc = useTranslations("common");
  return (
    <>
      {onQuery && (
        <div className={s.pickBar}>
          <SearchField label={tc("searchFor.designs")} className={s.pickSearch} autoFocus disabled={loading} value={query ?? ""} onChange={(v) => onQuery(v)} />
          {tools}
        </div>
      )}
      <Tiles className={s.pickGrid} testId={testId}>
        {items.map((p) => <Pick key={p.id} lib={lib} p={p} coverage={coverage?.get(p.id)} picked={picked?.id === p.id} onPick={() => onPick(p)} onOpen={() => onOpen(p)} />)}
      </Tiles>
      {!items.length && empty}
    </>
  );
}

/**
 * One pattern's card. Its size is said when it is pointed at; the line under it holds only the coverage, kept while that
 * comes so no tile grows.
 */
function Pick({ lib, p, picked, onPick, onOpen, coverage }: { lib: Library; p: PatternSummary; picked: boolean; onPick: () => void; onOpen: () => void; coverage?: Coverage }) {
  const t = useTranslations("home");
  const ts = useTranslations("stash");
  const src = usePreview(lib, p);
  // how many of its colours the stash has free
  const has = coverage?.all ? ts("coverage", { have: coverage.have, all: coverage.all }) : null;
  return (
    <div onDoubleClick={onOpen}>
      <Tile onPick={onPick} picked={picked} src={src} hint={t("size", { w: p.w, h: p.h })} title={p.name} label={p.name} sub={has ? <span title={ts("coverageTitle")} data-testid="coverage">{coverage!.have === coverage!.all ? <StateCell kind="ok">{has}</StateCell> : has}</span> : <span aria-hidden>{"\u00a0"}</span>} testId="pick-pattern" />
    </div>
  );
}
