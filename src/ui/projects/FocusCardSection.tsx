"use client";

import { useRef, useState } from "react";
import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { LogButton } from "../common/LogButton";
import { Popover } from "../kit";
import { FocusCardView } from "./FocusCardView";
import s from "./list.module.css";
import { LogTodaySection } from "./LogTodaySection";
import { ProjectMenuSection } from "./ProjectMenuSection";
import { StarButtonSection } from "./StarButtonSection";
import { useProgressOf } from "./useProgress";
import { useProjectFacts } from "./useProjectFacts";
import { useProjectPicture } from "./useProjectPicture";

/** A project in focus (the top card); the `first` one's button is the filled one. */
export function FocusCardSection({ lib, p, pattern, patterns, plan, first, canEdit, onNotice }: { lib: Library; p: Project; pattern: PatternSummary | undefined; patterns: PatternSummary[] | null; plan: ProjectPlan | undefined; first: boolean; canEdit: boolean; onNotice: (t: string) => void }) {
  const g = useProgressOf(p);
  return <FocusCardView p={p} pic={useProjectPicture(lib, p, pattern)} facts={useProjectFacts(p, plan)} done={g.done} total={g.total ?? null}
    star={<StarButtonSection p={p} canEdit={canEdit} onNotice={onNotice} />}
    action={canEdit && <LogFromCard p={p} first={first} />}
    menu={<ProjectMenuSection project={p} canEdit={canEdit} onNotice={onNotice} lib={lib} patterns={patterns} withFocus />} />;
}

/** Today's crosses of a card: its button and the panel it opens. */
function LogFromCard({ p, first }: { p: Project; first: boolean }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);
  return (<>
    <LogButton ref={button} main={first} open={open} onClick={() => setOpen(!open)} testId="log-open" />
    <Popover anchor={button} open={open} onClose={close} label={p.name} titled className={s.logPanel} testId="log-panel"><LogTodaySection p={p} onDone={close} /></Popover>
  </>);
}
