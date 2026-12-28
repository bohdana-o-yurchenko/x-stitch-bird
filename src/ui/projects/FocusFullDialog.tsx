"use client";

import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { FocusFullView, LeavingRow } from "./FocusFullView";
import { useFocusPictures } from "./useFocusPictures";
import { useProjectPicture } from "./useProjectPicture";

/** Three in focus already: which of them leaves for this one. */
export function FocusFullDialog({ name, others, onClose, onReplace }: { name: string; others: Project[]; onClose: () => void; onReplace: (other: Project) => void }) {
  const { lib, patternOf } = useFocusPictures();
  return (
    <FocusFullView name={name} onClose={onClose}>
      {others.map((p) => <Leaving key={p.id} lib={lib} p={p} pattern={patternOf(p)} onReplace={() => onReplace(p)} />)}
    </FocusFullView>
  );
}

function Leaving({ lib, p, pattern, onReplace }: { lib: Library; p: Project; pattern: PatternSummary | undefined; onReplace: () => void }) {
  return <LeavingRow name={p.name} src={useProjectPicture(lib, p, pattern).src ?? null} onReplace={onReplace} />;
}
