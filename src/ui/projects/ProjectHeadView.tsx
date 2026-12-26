"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { STATUSES, type Project, type Status } from "@/core/projects/projects";
import { Link } from "@/i18n/navigation";
import { cx, ui } from "../common/widgets";
import { Button, buttonClass, Menu } from "../kit";
import { InlineText } from "../common/InlineText";
import s from "./projectPage.module.css";
import { projectStyles as shared } from "../common/projectStyles";

/**
 * The project itself, in the left column (SPEC §15.71): its picture, its name and manufacturer (edited where they are),
 * its facts, its status as the path it follows (the current one says what it means), ★ and ⋯.
 */
export function ProjectHeadView({ p, picture, canEdit, place, patternNote, info, star, menu, onPhoto, onSetStatus, onRename, onMaker, makers }: {
  p: Project;
  picture: { src: string | null; photo: boolean };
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
}) {
  const t = useTranslations("projectsPage");
  const tr = useTranslations("roles");
  return (
    <aside className={s.side}>
      <div className={s.picture}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {picture.src ? <img src={picture.src} alt="" className={cx(picture.photo && s.pictureFill)} /> : !p.patternId && canEdit ? <Button size="sm" title={t("pastePhotoHint")} onClick={onPhoto}>{t("addPhoto")}</Button> : null}
      </div>
      <div className={s.titleBlock}>
        <Link href="/projects" className={cx(s.back, s.backSide)}>{t("backToProjects")}</Link>
        <h1 className={s.projectName}>
          <InlineText value={p.name} label={t("name")} canEdit={canEdit} required testId="project-name" onSave={onRename} />
        </h1>
        <p className={s.maker}>
          <InlineText value={p.maker ?? ""} label={t("maker")} placeholder={t("addMaker")} canEdit={canEdit} testId="project-maker" choices={{ list: makers, what: "maker" }} onSave={onMaker} />
        </p>
        {/* what it is, how long it'd take, what it costs: one list, labels left (B53, B56) */}
        {info}
      </div>
      {/* its status, one button (as StoryGraph's): the menu has all six, each with what it means */}
      <div className={shared.statusPick}>
        {/* its status, ★ and ⋯ in one row: what's done with the project, together */}
        <div className={s.statusRow}>
          {canEdit ? (
            <Menu className={cx(buttonClass(), shared.statusBtn)} title={t("status")} testId="project-status"
              label={<><span className={shared.statusDot} data-status={p.status} aria-hidden /><span>{t(`status_${p.status}`)}</span><span className={shared.statusCaret} aria-hidden>▾</span></>}
              items={STATUSES.map((st) => ({ label: t(`status_${st}`), checked: p.status === st, testId: `status-${st}`, onClick: () => p.status !== st && onSetStatus(st) }))} />
          ) : (
            <span className={cx(buttonClass(), shared.statusBtn)} data-testid="project-status"><span className={shared.statusDot} data-status={p.status} aria-hidden /><span>{t(`status_${p.status}`)}</span></span>
          )}
          {star}
          {menu}
        </div>
        <p className={shared.statusHint} data-testid="status-hint">{place ? <b>{t("placeTitle", { n: place })}. </b> : null}{t(`statusHint_${p.status}`)}</p>
      </div>
      {!canEdit && <p className={ui.hint} data-testid="read-only">{t("readOnly")}</p>}
      {!p.patternId && !p.file && canEdit && p.image && (
        <div className={s.sideActions}>
          <Button className={s.mainAction} title={t("pastePhotoHint")} onClick={onPhoto}>{t("changePhoto")}</Button>
        </div>
      )}

      {patternNote && <p className={cx(ui.hint, s.roleNote)} data-testid="pattern-not-editable">{tr("patternNote")}</p>}

    </aside>
  );
}
