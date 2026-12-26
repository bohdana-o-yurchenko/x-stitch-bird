"use client";

import { useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { usePreview } from "../common/Tiles";
import { cx } from "../common/widgets";
import { FabricPickDialog } from "../fabrics/FabricPickDialog";
import { NewProjectAboutView } from "./NewProjectAboutView";
import { NewProjectView } from "./NewProjectView";
import { useProjectPicture } from "./useProjectPicture";
import { useNewProject, type NewProjectProps } from "./useNewProject";
import s from "./newProject.module.css";

/**
 * A new project (SPEC §15.71, §15.77, §15.81): how — from one of my designs (picked from their pictures; the designing
 * role only), a pattern file, or a kit / chart not in the app — then one page laid out as the project's own: on the
 * left its picture (a kit's photo, without a pattern), its status (any, finished too — §15.75's "finished before"),
 * started: its dates, and another app's progress (optional, its days logged at once); on the right its name,
 * manufacturer (crosses, without a pattern) and the Fabric, Floss and Beads cards, each *kit | stash*. Without a
 * pattern, a card from the stash takes what's needed: the fabric's count and cut, the colours (ColourRows).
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
  // eslint-disable-next-line @next/next/no-img-element
  return <span className={s.npPicture}>{src && <img src={src} alt="" />}</span>;
}

function PickedPicture({ lib, p }: { lib: Library; p: PatternSummary }) {
  const src = usePreview(lib, p);
  // eslint-disable-next-line @next/next/no-img-element
  return <span className={s.npPicture}>{src && <img src={src} alt="" />}</span>;
}

function ManualPicture({ lib, image, onPick }: { lib: Library; image: string | null; onPick: () => void }) {
  const t = useTranslations("projectsPage");
  const { src } = useProjectPicture(lib, { image: image ?? undefined } as Project, undefined);
  return (
    <button type="button" className={cx(s.npPicture, s.npPhoto)} onClick={onPick} title={t("pastePhotoHint")} data-testid="new-project-photo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" /> : <span>{t("addPhoto")}</span>}
    </button>
  );
}
