"use client";

import type { Project } from "@/core/projects/projects";
import { ProgressCardView } from "./ProgressCardView";
import { LogTodaySection } from "./LogTodaySection";
import { ShareDialog } from "./Share";
import { useProgressLog } from "./useProgressLog";
import type { ProjectPicture } from "./useProjectPicture";

/** A started project's progress card. */
export function ProgressSection({ p, canEdit, picture }: { p: Project; canEdit: boolean; picture: ProjectPicture }) {
  const log = useProgressLog(p);
  return <ProgressCardView p={p} canEdit={canEdit} log={log} quickLog={<LogTodaySection p={p} row word="side" />}
    shareDialog={log.shareData && <ShareDialog kind="project" project={p} picture={picture.src ?? null} photo={picture.photo} {...log.shareData} onClose={() => log.setSharing(false)} />}
    onShare={() => log.setSharing(true)} onImport={log.importFile} onWhatIf={log.setWhatIf} onBy={log.setBy} />;
}
