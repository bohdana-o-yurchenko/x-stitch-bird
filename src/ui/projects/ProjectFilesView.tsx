"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { PatternExport } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, Link } from "@/i18n/navigation";
import { cx } from "../common/widgets";
import { exportItems } from "../common/exportItems";
import s from "./projectPage.module.css";
import { Button, buttonClass, Icon, Menu, Preview, Spinner } from "../kit";
import { FileCard } from "./FileCard";

const kb = (bytes: number) => Math.max(1, Math.round(bytes / 1024));

/** A project's files (SPEC §15.88, §15.92): the file it was made from, as it came, and that pattern (`ownPattern`). */
export function ProjectFilesView({ p, couldOpen, busy, ownPattern, onOpen, onDownload }: { p: Project; couldOpen: boolean; busy: string | null; ownPattern: ReactNode; onOpen: () => void; onDownload: () => void }) {
  const t = useTranslations("projectsPage");
  const ext = p.file?.name.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? "";
  return (
    <div className={s.files} data-testid="project-files">
      {p.file && (
        <FileCard testId="project-file" icon="file" title={t("originalFile")} name={p.file.name}
          facts={t("fileFacts", { w: p.file.w, h: p.file.h, kb: kb(p.file.size), stitches: p.needs?.stitches && !p.needs.manual ? ` · ${t("crossesCount", { n: p.needs.stitches })}` : "" })}
          sign={<span className={cx(s.thumb, s.fileTile)} aria-hidden>{ext ? `.${ext}` : ""}</span>}
          actions={<>
            {couldOpen && <Button icon="edit" disabled={!!busy} title={t("openAndEditHint")} onClick={onOpen} testId="file-open">{t(busy === "open" ? "openingFile" : "openAndEdit")}</Button>}
            <Button icon="download" disabled={!!busy} onClick={onDownload} testId="file-download">{t("downloadFile")}</Button>
          </>} />
      )}
      {ownPattern}
    </div>
  );
}

export function OwnPatternView({ pattern, src, details, designer, busy, onSave }: { pattern: PatternSummary; src: string | null; details: PatternSummary["details"] | null; designer: boolean; busy: string | null; onSave: (as: PatternExport) => void }) {
  const t = useTranslations("projectsPage");
  const tf = useTranslations("fileMenu");
  const th = useTranslations("home");
  return (
    <FileCard testId="project-own-pattern" icon="grid" title={t("ownPattern")} name={pattern.name}
      facts={`${th("size", { w: pattern.w, h: pattern.h })}${details?.stitches ? ` · ${t("crossesCount", { n: details.stitches })}` : ""}${pattern.designer ? ` · ${pattern.designer}` : ""}`}
      sign={<span className={s.thumb}><Preview src={src ?? undefined} ratio="1" fit="contain" grow pixelated /></span>}
      actions={<>
        {designer && <Link href={{ pathname: EDITOR, query: { open: pattern.id } }} className={buttonClass()} data-testid="project-open-pattern"><Icon name="edit" size="sm" />{t("editPattern")}</Link>}
        {/* the editor's Export, item for item */}
        <Menu className={buttonClass()} testId="pattern-export" items={exportItems(tf, onSave, { pdfHint: t("pdfLastSettings") })}
          label={busy && busy !== "open" && busy !== "file" ? <><Spinner size="sm" />{t("exporting")}</> : <><Icon name="download" size="sm" />{tf("export")}<Icon name="down" size="sm" /></>} />
      </>} />
  );
}
