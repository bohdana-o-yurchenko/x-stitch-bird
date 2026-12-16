"use client";

import type { Project } from "@/core/projects/projects";
import { ProgressCardView } from "./ProgressCardView";
import { QuickLogSection } from "./QuickLogSection";
import { ShareDialog } from "./Share";
import { useProgressLog } from "./useProgressLog";

/** A started project's progress card. */
export function ProgressSection({ p, canEdit, picture }: { p: Project; canEdit: boolean; picture: { src: string | null; photo: boolean } }) {
  const log = useProgressLog(p);
  return <ProgressCardView p={p} canEdit={canEdit} log={log} quickLog={<QuickLogSection p={p} />}
    shareDialog={log.shareData && <ShareDialog kind="project" project={p} picture={picture.src} photo={picture.photo} {...log.shareData} onClose={() => log.setSharing(false)} />}
    onShare={() => log.setSharing(true)} onImport={log.importFile} onWhatIf={log.setWhatIf} onBy={log.setBy} />;
}
