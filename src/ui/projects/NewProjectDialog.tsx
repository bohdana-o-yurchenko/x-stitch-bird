"use client";

import { useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { usePreview } from "../common/Tiles";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import { Preview } from "../kit";
import { NewProjectAboutView } from "./NewProjectAboutView";
import { NewProjectView } from "./NewProjectView";
import { useProjectPicture } from "./useProjectPicture";
import { useNewProject, type NewProjectProps } from "./useNewProject";
import s from "./newProject.module.css";

/**
 * A new project (SPEC §15.71, §15.77, §15.81): how — from one of my designs (picked from their pictures; the designing
 * role only), a pattern file, or a kit / chart not in the app — then one step: on the left its picture (a kit's photo,
 * without a pattern), its status (any, finished too — §15.75's "finished before"), started: its dates; on the right its
 * name, manufacturer (crosses, without a pattern), the Fabric, Floss and Beads lines, each *kit | stash*, and another
 * app's progress (optional, its days logged at once). Without a pattern, a line from the stash takes what's needed: the fabric's count and cut, the colours (ColourRows).
 * `pattern`: started from a pattern; `status`: the one to begin with.
 */
export function NewProjectDialog(props: NewProjectProps) {
  const vm = useNewProject(props);
  const { lib, makers, onClose } = props;
  const { picked, attached, image, pickPhoto, picking, setPicking, needs, pickFabric } = vm;
  // the project's picture: its pattern's, its file's chart, or a photo of the kit (without a pattern)
  const picture = picked ? <PickedPicture lib={lib} p={picked} /> : attached ? <FilePicture src={attached.src} />
    : <ManualPicture lib={lib} image={image} onPick={pickPhoto} />;
  const fabricPicker = picking && <FabricPickDialog help="project#project-fabric" count={needs.fabric.count} onClose={() => setPicking(false)} onPick={pickFabric} />;
  return <NewProjectView {...vm} lib={lib} onClose={onClose} about={<NewProjectAboutView {...vm} makers={makers} picture={picture} fabricPicker={fabricPicker} />} />;
}

function FilePicture({ src }: { src: string | null }) {
  return <Preview src={src} ratio="1" grow className={s.npPicture} />;
}

function PickedPicture({ lib, p }: { lib: Library; p: PatternSummary }) {
  const src = usePreview(lib, p);
  return <Preview src={src} ratio="1" grow className={s.npPicture} />;
}

/** A kit's photo: its place to add one; the photo itself is pressed to take another. */
function ManualPicture({ lib, image, onPick }: { lib: Library; image: string | null; onPick: () => void }) {
  const t = useTranslations("projectsPage");
  const { src } = useProjectPicture(lib, { image: image ?? undefined } as Project, undefined);
  if (!src) return <Preview ratio="1" className={s.npPicture} add={{ label: t("addPhoto"), title: t("pastePhotoHint"), onClick: onPick, testId: "new-project-photo" }} />;
  return (
    <button type="button" className={s.npPhoto} onClick={onPick} title={t("pastePhotoHint")} data-testid="new-project-photo">
      <Preview src={src} ratio="1" grow />
    </button>
  );
}
