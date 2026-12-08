"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { countByKind, parseStashCsv, stashToCsv, type Known, type ReadStash, type StashKind } from "@/core/stash/transfer";
import { today } from "@/core/projects/progress";
import { ownFabrics } from "@/editor/fabrics";
import { createLibrary } from "@/editor/library";
import { importStash } from "@/editor/stashFile";
import { downloadFile } from "@/platform/files";
import { Modal, ui } from "../common/widgets";
import { showToast } from "../common/PageToast";
import { usePlan } from "../projects/useProjects";
import { useStash } from "./useStash";
import { undoAll, useSitting } from "./sitting";
import s from "./stashFile.module.css";
import { ButtonGroup, iconButtonClass, Menu } from "../kit";

/*
 * The whole stash out and in (BACKLOG), from Floss, Beads and Fabrics: ⋯ ▸ this page's part or all of it as a CSV
 * (it opens in any spreadsheet); ⋯ ▸ Import — a file read, what it holds said, then added to what's there or in place
 * of it, with Undo.
 */

/** One's own colours and fabrics: the file names them, and reads them back. */
async function knownNow(): Promise<Known> {
  const lib = createLibrary();
  const [threads, fabrics] = await Promise.all([lib.peekThreads() ?? lib.threads(), ownFabrics.peek() ?? ownFabrics.list()]);
  return { threads: threads ?? [], fabrics: fabrics ?? [] };
}

export function StashFileMenu({ kind }: { kind: StashKind }) {
  const t = useTranslations("stash");
  const { items, level } = useStash();
  const plan = usePlan();
  // what this sitting changed in the Stash view: undone all at once
  const changed = useSitting();
  const file = useRef<HTMLInputElement>(null);
  const [read, setRead] = useState<(ReadStash & { name: string }) | null>(null);
  if (level === "none" || !items) return null;
  const canEdit = level === "use";
  const save = async (kinds: StashKind[], part: string) => {
    const csv = stashToCsv(items.values(), await knownNow(), kinds);
    downloadFile(`ptashechka-${part}-${today()}.csv`, new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }));
  };
  const open = async (f: File | undefined) => {
    if (!f) return;
    const text = await f.text();
    setRead({ ...parseStashCsv(text, await knownNow(), kind), name: f.name });
  };
  return (
    <>
      <Menu className={iconButtonClass({ kind: "more" })} title={t("fileTitle")} label="⋯" testId="stash-file" items={[
        { label: t(`export_${kind}`), onClick: () => void save([kind], t(`file_${kind}`)) },
        { label: t("exportAll"), onClick: () => void save(["thread", "bead", "fabric"], t("file_all")) },
        ...(canEdit ? [{ label: t("import"), onClick: () => file.current?.click() }] : []),
        ...(changed > 0 ? ["-" as const, { label: t("undoSitting", { n: changed }), testId: "undo-sitting", onClick: () => void undoAll().then((ok) => showToast(t(ok ? "undoneSitting" : "notSaved"))) }] : []),
      ]} />
      <input ref={file} type="file" accept=".csv,text/csv,text/plain" hidden onChange={(e) => {
        void open(e.target.files?.[0]);
        e.target.value = "";
      }} data-testid="stash-file-input" />
      {read && <ImportDialog read={read} booked={new Set(plan?.pieces.keys() ?? [])} onClose={() => setRead(null)} />}
    </>
  );
}

/** What a file holds, and how it goes in: added to what's there (the usual), or in place of what's there of its kinds. */
function ImportDialog({ read, booked, onClose }: { read: ReadStash & { name: string }; booked: ReadonlySet<string>; onClose: () => void }) {
  const t = useTranslations("stash");
  const [mode, setMode] = useState<"add" | "replace">("add");
  const counts = countByKind(read.items);
  const kinds = (["thread", "bead", "fabric"] as const).filter((k) => counts[k] > 0);
  const found = kinds.map((k) => t(`found_${k}`, { n: counts[k] })).join(" · ");
  const go = async () => {
    const { ok, undo } = await importStash(read.items, mode, kinds, booked);
    showToast(ok ? t("imported", { what: found }) : t("importPartly"), undo ?? undefined);
    return true;
  };
  const shown = read.skipped.slice(0, 6);
  return (
    <Modal title={t("importTitle")} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t(mode === "add" ? "importAdd" : "importReplace"), primary: true, danger: mode === "replace", disabled: !read.items.length, onClick: go }]}>
      <p className={s.file}>{read.name}</p>
      {read.items.length ? <p className={s.found} data-testid="import-found">{found}</p> : <p className={ui.warn}>{t("importNothing")}</p>}
      {read.skipped.length > 0 && (
        <div className={s.skipped} data-testid="import-skipped">
          <p>{t("skippedN", { n: read.skipped.length })}</p>
          <ul>{shown.map((x) => <li key={x.line}>{t(`skipped_${x.why}`, { line: x.line })}</li>)}</ul>
          {read.skipped.length > shown.length && <p className={ui.hint}>{t("andMore", { n: read.skipped.length - shown.length })}</p>}
        </div>
      )}
      {read.items.length > 0 && (
        <ButtonGroup look="card" className={s.modes} value={mode} onChange={setMode} options={[
          { value: "add" as const, label: <><b>{t("modeAdd")}</b><small className={s.modeHint}>{t("modeAddHint")}</small></> },
          { value: "replace" as const, testId: "import-replace", label: <><b>{t("modeReplace", { kinds: kinds.map((k) => t(`kind_${k}`)).join(", ") })}</b><small className={s.modeHint}>{t("modeReplaceHint")}</small></> },
        ]} />
      )}
    </Modal>
  );
}

