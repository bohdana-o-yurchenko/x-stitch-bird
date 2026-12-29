"use client";

import { InUseRow, usesListClass } from "../../common/InUseRow";
import { ProjectLine } from "../../common/ProjectLine";
import { UsesList } from "../../common/UsesList";
import type { PatternSummary } from "@/editor/types";
import { NIGHT, PICTURE } from "../samples";
import { choice, definePlay, text, width } from "./play";

export const UsesListPlay = definePlay({
  height: 200,
  knobs: {
    title: text("У моїх дизайнах"),
    items: choice<"designs" | "projects" | "loading" | "none">({ designs: 1, projects: 1, loading: 1, none: 1 }, "designs"),
    empty: text("Поки немає в жодному моєму дизайні."),
    width: width(300),
  },
  draw: ({ title, items, empty }) => (
    <UsesList title={title} empty={empty} testId="pg-uses-list" preview={async () => NIGHT}
      items={items === "loading" ? null : items === "designs" ? [{ id: "p1", name: "Зимова сова", w: 80, h: 100 } as PatternSummary] : []}
      instead={items === "projects" ? <ul className={usesListClass}><InUseRow href="/projects" name="Лелеки над озером" src={PICTURE} line={<ProjectLine status="active" rest={["відкладено 20 м"]} />} /></ul> : undefined} />
  ),
});
