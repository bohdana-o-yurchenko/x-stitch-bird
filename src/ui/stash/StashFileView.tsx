"use client";

import type { RefObject } from "react";
import { useTranslations } from "next-intl";
import type { StashKind } from "@/core/stash/transfer";
import { Modal } from "../common/widgets";
import s from "./stashFile.module.css";
import { Card, Check, MoreMenu, type MenuItem } from "../kit";
import type { StashRead } from "./useStashFile";

/** ⋯ ▸ this page's part or all of the stash as a CSV; ⋯ ▸ Import; ⋯ ▸ take back the sitting's changes. */
export function StashFileMenuView({ ready, kind, canEdit, changed, file, importDialog, extra = [], onExportPart, onExportAll, onPickFile, onFile, onUndoSitting }: {
  kind: StashKind;
  ready: boolean;
  canEdit: boolean;
  /** What this sitting changed. */
  changed: number;
  file: RefObject<HTMLInputElement | null>;
  /** The import dialog, while a file is read. */
  importDialog: React.ReactNode;
  extra?: MenuItem[];
  onExportPart: () => void;
  onExportAll: () => void;
  onPickFile: () => void;
  onFile: (f: File | undefined) => void;
  onUndoSitting: () => void;
}) {
  const t = useTranslations("stash");
  return (
    <>
      <MoreMenu label={t("fileTitle")} testId="stash-file" items={[
        { label: t(`export_${kind}`), testId: "stash-export", icon: "download", disabled: !ready, onClick: onExportPart },
        { label: t("exportAll"), testId: "stash-export-all", icon: "download", disabled: !ready, onClick: onExportAll },
        ...(canEdit ? [{ label: t("import"), testId: "stash-import", icon: "upload" as const, onClick: onPickFile }] : []),
        ...(changed > 0 ? ["-" as const, { label: t("undoSitting", { n: changed }), icon: "undo" as const, testId: "undo-sitting", onClick: onUndoSitting }] : []),
        ...(extra.length ? ["-" as const, ...extra] : []),
      ]} />
      <input ref={file} type="file" accept=".csv,text/csv,text/plain" hidden onChange={(e) => {
        onFile(e.target.files?.[0]);
        e.target.value = "";
      }} data-testid="stash-file-input" />
      {importDialog}
    </>
  );
}

/** What a file holds, and how it goes in: added to what's there (the usual), or in place of what's there of its kinds. */
export function ImportDialogView({ read, mode, onMode, kinds, found, onGo, onClose }: {
  read: StashRead;
  mode: "add" | "replace";
  onMode: (m: "add" | "replace") => void;
  kinds: readonly ("thread" | "bead" | "fabric")[];
  found: string;
  onGo: () => Promise<boolean>;
  onClose: () => void;
}) {
  const t = useTranslations("stash");
  const shown = read.skipped.slice(0, 6);
  return (
    <Modal icon="upload" testId="import-stash" title={t("importTitle")} help="stash#stash-csv" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t(mode === "add" ? "importAdd" : "importReplace"), primary: true, danger: mode === "replace", disabled: !read.items.length, onClick: onGo }]}>
      <p className={s.file}>{read.name}</p>
      {read.items.length ? <p className={s.found} data-testid="import-found">{found}</p> : <p className={s.nothing}>{t("importNothing")}</p>}
      {read.skipped.length > 0 && (
        <Card block icon="alert" title={t("skippedN", { n: read.skipped.length })} className={s.skipped} testId="import-skipped">
          <ul className={s.lines}>{shown.map((x) => <li key={x.line}>{t(`skipped_${x.why}`, { line: x.line })}</li>)}</ul>
          {read.skipped.length > shown.length && <p className={s.more}>{t("andMore", { n: read.skipped.length - shown.length })}</p>}
        </Card>
      )}
      {read.items.length > 0 && (
        <div className={s.modes} role="radiogroup" aria-label={t("importTitle")}>
          <Check kind="radio" tile name="import-mode" checked={mode === "add"} testId="import-add" onChange={() => onMode("add")} hint={t("modeAddHint")}>{t("modeAdd")}</Check>
          <Check kind="radio" tile name="import-mode" checked={mode === "replace"} onChange={() => onMode("replace")} hint={t("modeReplaceHint")} testId="import-replace">{t("modeReplace", { kinds: kinds.map((k) => t(`kind_${k}`)).join(", ") })}</Check>
        </div>
      )}
    </Modal>
  );
}
