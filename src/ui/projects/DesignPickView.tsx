"use client";

import { useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { PatternPicker } from "../common/PatternPicker";
import { ui } from "../common/widgets";
import { Checkbox } from "../kit";
import type { usePatternPicker } from "./usePatternPicker";

/** One of my designs to pick, in New project and to link: searched, those in the stash first when asked, how much of each is there. */
export function DesignPickView({ lib, pick, picked, onPick, onOpen }: {
  lib: Library;
  pick: ReturnType<typeof usePatternPicker>;
  picked: PatternSummary | null;
  onPick: (p: PatternSummary) => void;
  /** Double-clicked: picked, and on. */
  onOpen: (p: PatternSummary) => void;
}) {
  const t = useTranslations("projectsPage");
  return (
    <PatternPicker lib={lib} items={pick.shown} query={pick.query} onQuery={pick.setQuery} coverage={pick.coverage} picked={picked} testId="pick-patterns"
      tools={
        // there from the first, waiting for the stash: nothing appears beside the search later
        <Checkbox onChange={pick.setFromStash} checked={pick.fromStash} disabled={!pick.coverage} testId="pick-from-stash">
          {t("sortFromStash")}
        </Checkbox>
      }
      onPick={onPick}
      onOpen={onOpen}
      empty={<p className={ui.hint}>{t("noMatch")}</p>} />
  );
}
