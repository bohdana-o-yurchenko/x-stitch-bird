"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { Translate } from "@/core/labels/keyLabel";
import type { Library, PatternExport } from "@/editor/library";
import { projectFile, projectsStore } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, Link, useRouter } from "@/i18n/navigation";
import { downloadFile } from "@/platform/files";
import { useRoles } from "../account/mode";
import { cx, ui } from "../common/widgets";
import { exportItems } from "../common/exportItems";
import { usePreview } from "../common/Tiles";
import { projectNeeds } from "./needs";
import s from "./projects.module.css";
import { Button, buttonClass, Card, Menu } from "../kit";

const kb = (bytes: number) => Math.max(1, Math.round(bytes / 1024));

/**
 * A project's files (SPEC §15.88, §15.92), as the page's other cards — a picture, the name and its facts, what's done
 * with it in the head: the file it was made from, as it came (its kind on a tile) — downloaded any time, and (with
 * the designing role) opened as a pattern of one's own, made only then; and that pattern — edited, or exported with
 * the editor's own Export items.
 */
export function ProjectFiles({ p, lib, pattern, canEdit, onPatterns, onNotice }: { p: Project; lib: Library; pattern: PatternSummary | undefined; canEdit: boolean; onPatterns: () => void; onNotice: (text: string) => void }) {
  const t = useTranslations("projectsPage");
  const root = useTranslations();
  const router = useRouter();
  const roles = useRoles();
  const designer = !!roles?.design;
  const [busy, setBusy] = useState<string | null>(null);
  // how many patterns the account still takes: asked when a file could become one
  const [room, setRoom] = useState<{ used: number; max: number } | null>(null);
  const couldOpen = designer && canEdit && !!p.file && !pattern;
  useEffect(() => {
    if (!couldOpen) return;
    let live = true;
    void lib.usage().then((u) => live && u && setRoom({ used: u.patterns, max: u.maxPatterns }));
    return () => void (live = false);
  }, [couldOpen, lib]);
  if (!p.file && !pattern) return null;
  const full = !!room && room.used >= room.max;
  /** One thing at a time; what couldn't be done is said. */
  const doing = async (what: string, act: () => Promise<boolean>) => {
    setBusy(what);
    const ok = await act().catch(() => false);
    setBusy(null);
    if (!ok) onNotice(t("fileProblem"));
  };
  const download = () => doing("file", async () => {
    const blob = await projectFile(p.file!);
    if (!blob) return false;
    downloadFile(p.file!.name, blob);
    return true;
  });
  const open = () => doing("open", async () => {
    const blob = await projectFile(p.file!);
    const made = blob && (await lib.addFile(new File([blob], p.file!.name)));
    if (!made) return false;
    const needs = await projectNeeds(lib, { ...p, patternId: made.id }, p.fabric);
    if (!(await projectsStore.update(p.id, (q) => ({ ...q, patternId: made.id, ...(needs ? { needs, needsAt: made.updatedAt } : {}) })))) return false;
    onPatterns();
    router.push({ pathname: EDITOR, query: { open: made.id } });
    return true;
  });
  const save = (as: PatternExport) => {
    setBusy(as);
    void lib.exportPattern(pattern!.id, as, root as unknown as Translate).then((r) => {
      setBusy(null);
      if (r === "failed") onNotice(t("fileProblem"));
      if (r === "nothing") onNotice(root("toasts.pkNothing"));
    });
  };
  const ext = p.file?.name.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? "";
  return (
    <div className={s.files} data-testid="project-files">
      {p.file && (
        <Card title={t("originalFile")} testId="project-file"
          actions={<>
            {couldOpen && <Button size="sm" disabled={!!busy || full || !room} title={full ? t("patternsFull", { max: room!.max }) : t("openAndEditHint")} onClick={() => void open()} testId="file-open">{t(busy === "open" ? "openingFile" : "openAndEdit")}</Button>}
            <Button size="sm" disabled={!!busy} onClick={() => void download()} testId="file-download">{t("downloadFile")}</Button>
          </>}>
          <div className={s.fileRow}>
            <span className={cx(s.thumb, s.fileTile)} aria-hidden>{ext ? `.${ext}` : ""}</span>
            <span className={s.fileWhat}><b title={p.file.name}>{p.file.name}</b><small className={ui.hint}>{t("fileFacts", { w: p.file.w, h: p.file.h, kb: kb(p.file.size), stitches: p.needs?.stitches && !p.needs.manual ? ` · ${t("crossesCount", { n: p.needs.stitches })}` : "" })}</small></span>
          </div>
        </Card>
      )}
      {pattern && <OwnPattern lib={lib} pattern={pattern} designer={designer} busy={busy} onSave={save} />}
    </div>
  );
}

function OwnPattern({ lib, pattern, designer, busy, onSave }: { lib: Library; pattern: PatternSummary; designer: boolean; busy: string | null; onSave: (as: PatternExport) => void }) {
  const t = useTranslations("projectsPage");
  const tf = useTranslations("fileMenu");
  const th = useTranslations("home");
  const src = usePreview(lib, pattern);
  // its crosses, once its details are read (its summary's, until then)
  const [details, setDetails] = useState(pattern.details ?? null);
  useEffect(() => {
    let live = true;
    void lib.details(pattern).then((d) => live && d && setDetails(d));
    return () => {
      live = false;
    };
  }, [lib, pattern]);
  return (
    <Card title={t("ownPattern")} testId="project-own-pattern"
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
