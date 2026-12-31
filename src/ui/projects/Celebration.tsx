"use client";

import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";
import { daysBetween } from "@/core/time/days";
import { CelebrationView } from "./CelebrationView";
import { LeftoversDialog } from "./LeftoversDialog";
import { ShareDialog } from "./Share";
import { useCelebration } from "./useCelebration";
import type { ProjectPicture } from "./useProjectPicture";

/**
 * A project just finished (SPEC §15.91): its picture stitched once more by the days of the diary, what went into it —
 * crosses, days, hours, from when to when —, then the seal and a rain of paper (drawn here: no library; with less motion
 * the finished picture and no rain). *Поділитися…* (the share card),
 * *Додати залишки з набору…* (when floss or beads came from its kit: the plan as it was before finishing) or *Ура!*.
 */
export function Celebration({ p, plan, picture, onClose }: { p: Project; plan?: ProjectPlan; picture: ProjectPicture; onClose: () => void }) {
  const { g, crosses, sharing, leftovers, ...vm } = useCelebration(p, plan, picture, onClose);
  // the kit's leftovers: their dialog takes the congratulations' place; closing it closes both
  if (leftovers && plan) return <LeftoversDialog plan={plan} onClose={onClose} />;
  // Share: the share dialog takes the congratulations' place; closing it closes both
  if (sharing)
    return <ShareDialog kind="project" project={p} picture={picture.src ?? null} photo={picture.photo} done={crosses} total={g.total} share={1} forecast={null} history={g.days.map((d) => ({ day: d.entry.day, total: d.total }))} best={g.days.reduce((a, d) => Math.max(a, d.stitches), 0)}
      days={daysBetween(p.started, p.finished)} onClose={onClose} />;
  return <CelebrationView p={p} picture={picture} onClose={onClose} {...vm} />;
}
