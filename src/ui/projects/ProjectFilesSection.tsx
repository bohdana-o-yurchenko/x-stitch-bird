"use client";

import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { OwnPatternView, ProjectFilesView } from "./ProjectFilesView";
import { useOwnPattern, useProjectFiles } from "./useProjectFiles";

/** A project's files: the one it was made from, and its pattern. */
export function ProjectFilesSection({ p, lib, pattern, canEdit, onPatterns, onNotice }: { p: Project; lib: Library; pattern: PatternSummary | undefined; canEdit: boolean; onPatterns: () => void; onNotice: (text: string) => void }) {
  const f = useProjectFiles({ p, lib, pattern, canEdit, onPatterns, onNotice });
  if (!p.file && !pattern) return null;
  return <ProjectFilesView p={p} couldOpen={f.couldOpen} busy={f.busy} onOpen={() => void f.open()} onDownload={() => void f.download()}
    ownPattern={pattern && <OwnPatternSection first={!p.file} lib={lib} pattern={pattern} designer={f.designer} busy={f.busy} onSave={f.save} />} />;
}

function OwnPatternSection({ first, lib, pattern, designer, busy, onSave }: { first: boolean; lib: Library; pattern: PatternSummary; designer: boolean; busy: string | null; onSave: Parameters<typeof OwnPatternView>[0]["onSave"] }) {
  const o = useOwnPattern(lib, pattern);
  return <OwnPatternView first={first} pattern={pattern} src={o.src ?? null} details={o.details} designer={designer} busy={busy} onSave={onSave} />;
}
