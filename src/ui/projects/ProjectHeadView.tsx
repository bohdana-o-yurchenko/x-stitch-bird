"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Project, Status } from "@/core/projects/projects";
import { ui } from "../common/widgets";
import { Button, Notice, Preview } from "../kit";
import { PanelPart, SidePanel } from "../common/SidePanel";
import { InlineText } from "../common/InlineText";
import { StatusSelect } from "../common/StatusSelect";
import s from "./projectPage.module.css";
import type { ProjectPicture } from "./useProjectPicture";

/**
 * The project itself (SPEC §15.71): at the side its picture, status, ★ and ⋯ and facts; beside it its name and
 * manufacturer (edited where they are) over the page's tabs.
 */
export function ProjectHeadView({ p, picture, canEdit, place, patternNote, info, star, menu, onPhoto, onSetStatus, onRename, onMaker, makers, children }: {
  p: Project;
  picture: ProjectPicture;
  canEdit: boolean;
  /** Its place in the queue, when it has one. */
  place: number | null | undefined;
  /** Stitching only: the pattern isn't opened in the editor — said plainly. */
  patternNote: boolean;
  /** Its facts list, ★ and ⋯ (connected parts). */
  info: ReactNode;
  star: ReactNode;
  menu: ReactNode;
  onPhoto: () => void;
  onSetStatus: (st: Status) => void;
  onRename: (name: string) => Promise<unknown>;
  onMaker: (maker: string) => Promise<unknown>;
  /** The maker field's choices. */
  makers: readonly string[];
  /** Under the name: the tabs and what is in them. */
  children: ReactNode;
}) {
  const t = useTranslations("projectsPage");
  const tr = useTranslations("roles");
  return (
    <div className={s.cols}>
      <SidePanel label={p.name} stack>
        <PanelPart>
          <div className={s.picture}>
            <Preview src={picture.src} ratio="1" fit="contain" grow pixelated={!picture.photo} testId="project-picture"
              add={!picture.src && !p.patternId && canEdit ? { label: t("addPhoto"), title: t("pastePhotoHint"), onClick: onPhoto } : undefined} />
          </div>
        </PanelPart>
        <PanelPart ground>
          {/* its status, ★ and ⋯ in one row: what's done with the project, together; what the status means under them */}
          <StatusSelect ground say value={p.status} place={place} onChange={canEdit ? onSetStatus : undefined} testId="project-status">
            {star}
            {menu}
          </StatusSelect>
          {!canEdit && <p className={ui.hint} data-testid="read-only">{t("readOnly")}</p>}
        </PanelPart>
        <PanelPart>
          {info}
          {!p.patternId && !p.file && canEdit && p.image && <Button className={s.photoButton} testId="change-photo" title={t("pastePhotoHint")} onClick={onPhoto}>{t("changePhoto")}</Button>}
          {patternNote && <Notice size="sm" testId="pattern-not-editable">{tr("patternNote")}</Notice>}
        </PanelPart>
      </SidePanel>
      <main className={s.main}>
        <h1 className={s.projectName}>
          <InlineText value={p.name} label={t("name")} canEdit={canEdit} required testId="project-name" onSave={onRename} />
        </h1>
        <p className={s.maker}>
          <InlineText value={p.maker ?? ""} label={t("maker")} placeholder={t("addMaker")} canEdit={canEdit} testId="project-maker" choices={{ list: makers, what: "maker" }} onSave={onMaker} />
        </p>
        {children}
      </main>
    </div>
  );
}
