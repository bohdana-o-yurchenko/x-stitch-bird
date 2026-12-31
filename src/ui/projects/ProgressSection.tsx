"use client";

import type { Project } from "@/core/projects/projects";
import { ProgressCardView } from "./ProgressCardView";
import { DiarySection } from "./DiarySection";
import { LogTodaySection } from "./LogTodaySection";
import { ShareDialog } from "./Share";
import { useProgressLog } from "./useProgressLog";
import type { ProjectPicture } from "./useProjectPicture";

/** A started project's Progress tab. */
export function ProgressSection({ p, canEdit, picture, end, onPick, onDiary }: {
  p: Project; canEdit: boolean; picture: ProjectPicture; end: HTMLElement | null; onPick: (day: string) => void; onDiary: () => void;
}) {
  const log = useProgressLog(p);
  return <ProgressCardView p={p} canEdit={canEdit} log={log} end={end} onPick={onPick} quickLog={<LogTodaySection p={p} row word="side" />}
    recent={<DiarySection p={p} canEdit={canEdit} recent={onDiary} />}
    shareDialog={log.shareData && <ShareDialog kind="project" project={p} picture={picture.src ?? null} photo={picture.photo} {...log.shareData} onClose={() => log.setSharing(false)} />}
    onShare={() => log.setSharing(true)} onImport={log.importFile} onWhatIf={log.setWhatIf} onBy={log.setBy} />;
}
