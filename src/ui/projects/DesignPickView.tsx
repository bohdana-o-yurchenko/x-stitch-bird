"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { Async } from "../common/Async";
import { PatternPicker } from "../common/PatternPicker";
import { Button, Check, Placeholder, Waiting } from "../kit";
import type { usePatternPicker } from "./usePatternPicker";
import s from "./newProject.module.css";

/**
 * One of my designs to pick, in New project and to link: searched, those in the stash first when asked, how much of each
 * is there. While they're coming (`loading`) their place waits; unreadable (`failed`), it says so with Try again.
 */
export function DesignPickView({ lib, pick, picked, onPick, onOpen, loading, failed, onRetry }: {
  lib: Library;
  pick: ReturnType<typeof usePatternPicker>;
  picked: PatternSummary | null;
  onPick: (p: PatternSummary) => void;
  /** Double-clicked: picked, and on. */
  onOpen: (p: PatternSummary) => void;
  loading?: boolean;
  failed?: boolean;
  onRetry?: () => void;
}) {
  const t = useTranslations("projectsPage");
  const picker = (items: readonly PatternSummary[], empty: ReactNode, coming = false) => (
    <PatternPicker lib={lib} items={items} query={pick.query} onQuery={pick.setQuery} coverage={pick.coverage} picked={picked} testId="pick-patterns"
      tools={
        // there from the first, waiting for the stash: nothing appears beside the search later
        <Check onChange={pick.setFromStash} checked={pick.fromStash} disabled={loading || !pick.coverage} testId="pick-from-stash">
          {t("sortFromStash")}
        </Check>
      }
      onPick={onPick}
      onOpen={onOpen}
      empty={empty}
      loading={coming} />
  );
  return (
    <Async data={loading || failed ? null : pick.shown} failed={failed} onRetry={onRetry} errorTitle={t("designsFailed")} errorHint={t("designsFailedHint")}
      className={s.pick} waiting={picker([], <Waiting height={240} />, true)}>
      {(shown) => picker(shown, pick.query
        ? (
          <Placeholder size="sm" art="noMatch" title={t("noMatch")} hint={t("pickNoMatchHint")}>
            <Button testId="pick-clear" onClick={() => pick.setQuery("")}>{t("clearFilters")}</Button>
          </Placeholder>
        )
        : <Placeholder size="sm" title={t("noPatterns")} />)}
    </Async>
  );
}
