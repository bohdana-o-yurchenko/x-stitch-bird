"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { PatternExport } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, Link } from "@/i18n/navigation";
import { HelpLink } from "../common/HelpLink";
import { cx, ui } from "../common/widgets";
import { exportItems } from "../common/exportItems";
import s from "./projectPage.module.css";
import { Button, buttonClass, Card, Menu } from "../kit";

const kb = (bytes: number) => Math.max(1, Math.round(bytes / 1024));

/**
 * A project's files (SPEC §15.88, §15.92), as the page's other cards — a picture, the name and its facts, what's done
 * with it in the head: the file it was made from, as it came (its kind on a tile), and that pattern (`ownPattern`).
 */
export function ProjectFilesView({ p, couldOpen, busy, ownPattern, onOpen, onDownload }: { p: Project; couldOpen: boolean; busy: string | null; ownPattern: ReactNode; onOpen: () => void; onDownload: () => void }) {
  const t = useTranslations("projectsPage");
  const ext = p.file?.name.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? "";
  return (
    <div className={s.files} data-testid="project-files">
      {p.file && (
        <Card title={<>{t("originalFile")}<HelpLink to="projects#project-menu" /></>} testId="project-file"
          actions={<>
            {couldOpen && <Button size="sm" disabled={!!busy} title={t("openAndEditHint")} onClick={onOpen} testId="file-open">{t(busy === "open" ? "openingFile" : "openAndEdit")}</Button>}
            <Button size="sm" disabled={!!busy} onClick={onDownload} testId="file-download">{t("downloadFile")}</Button>
          </>}>
          <div className={s.fileRow}>
            <span className={cx(s.thumb, s.fileTile)} aria-hidden>{ext ? `.${ext}` : ""}</span>
            <span className={s.fileWhat}><b title={p.file.name}>{p.file.name}</b><small className={ui.hint}>{t("fileFacts", { w: p.file.w, h: p.file.h, kb: kb(p.file.size), stitches: p.needs?.stitches && !p.needs.manual ? ` · ${t("crossesCount", { n: p.needs.stitches })}` : "" })}</small></span>
          </div>
        </Card>
      )}
      {ownPattern}
    </div>
  );
}

export function OwnPatternView({ first, pattern, src, details, designer, busy, onSave }: { /** The first of the files: the "?" is by its name. */ first: boolean; pattern: PatternSummary; src: string | null; details: PatternSummary["details"] | null; designer: boolean; busy: string | null; onSave: (as: PatternExport) => void }) {
  const t = useTranslations("projectsPage");
  const tf = useTranslations("fileMenu");
  const th = useTranslations("home");
  return (
    <Card title={<>{t("ownPattern")}{first && <HelpLink to="projects#project-menu" />}</>} testId="project-own-pattern"
      actions={<>
        {designer && <Link href={{ pathname: EDITOR, query: { open: pattern.id } }} className={buttonClass({ size: "sm" })} data-testid="project-open-pattern">{t("editPattern")}</Link>}
        {/* the editor's Export, item for item */}
        <Menu className={buttonClass({ size: "sm" })} testId="pattern-export" items={exportItems(tf, onSave, { pdfHint: t("pdfLastSettings") })}
          label={busy && busy !== "open" && busy !== "file" ? <><span className={s.exportSpin} aria-hidden />{t("exporting")}</> : <>{tf("export")} ▾</>} />
      </>}>
      <div className={s.fileRow}>
        <span className={s.thumb}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src && <img src={src} alt="" />}
        </span>
        <span className={s.fileWhat}><b>{pattern.name}</b><small className={ui.hint}>{th("size", { w: pattern.w, h: pattern.h })}{details?.stitches ? ` · ${t("crossesCount", { n: details.stitches })}` : ""}{pattern.designer ? ` · ${pattern.designer}` : ""}</small></span>
      </div>
    </Card>
  );
}
