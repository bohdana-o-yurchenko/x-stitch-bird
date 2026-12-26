"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { countByKind, parseStashCsv, stashToCsv, type Known, type ReadStash, type StashKind } from "@/core/stash/transfer";
import { today } from "@/core/projects/progress";
import { ownFabrics } from "@/editor/fabrics";
import { sharedLibrary } from "@/editor/library";
import { importStash } from "@/editor/stashFile";
import { downloadFile } from "@/platform/files";
import { showError, showToast } from "../common/PageToast";
import { usePlan } from "../projects/useProjects";
import { useRoleKnown } from "../account/useRole";
import { useNotes } from "./useNotes";
import { useStash } from "./useStash";
import { undoAll } from "@/editor/stashSitting";
import { useSitting } from "./useSitting";

/*
 * The whole stash out and in (BACKLOG), from Floss, Beads and Fabrics: this page's part or all of it as a CSV (it opens
 * in any spreadsheet); Import — a file read, what it holds said, then added to what's there or in place of it, with Undo.
 */

/** One's own colours and fabrics: the file names them, and reads them back. */
async function knownNow(): Promise<Known> {
  const lib = sharedLibrary();
  const [threads, fabrics] = await Promise.all([lib.peekThreads() ?? lib.threads(), ownFabrics.peek() ?? ownFabrics.list()]);
  return { threads: threads ?? [], fabrics: fabrics ?? [] };
}

export type StashRead = ReadStash & { name: string };

/** The ⋯ of the stash: export (this page's part, or all), import, and the sitting's changes taken back. */
export function useStashFile(kind: StashKind) {
  const t = useTranslations("stash");
  const { items, level } = useStash();
  const notes = useNotes();
  const known = useRoleKnown("stitch");
  const plan = usePlan();
  // what this sitting changed in the Stash view: undone all at once
  const changed = useSitting();
  const file = useRef<HTMLInputElement>(null);
  const [read, setRead] = useState<StashRead | null>(null);
  const save = async (kinds: StashKind[], part: string) => {
    const csv = stashToCsv(items!.values(), await knownNow(), kinds, notes.byRef);
    downloadFile(`ptashechka-${part}-${today()}.csv`, new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }));
  };
  return {
    /** Nothing to offer: no access. Until the stash is here, its place is kept and nothing is offered to export. */
    hidden: known === "none",
    ready: !!items,
    canEdit: level === "use",
    changed, file, read,
    closeRead: () => setRead(null),
    booked: new Set(plan?.pieces.keys() ?? []),
    exportPart: () => void save([kind], t(`file_${kind}`)),
    exportAll: () => void save(["thread", "bead", "fabric"], t("file_all")),
    pickFile: () => file.current?.click(),
    open: async (f: File | undefined) => {
      if (!f) return;
      const text = await f.text();
      setRead({ ...parseStashCsv(text, await knownNow(), kind), name: f.name });
    },
    undoSitting: () => void undoAll().then((ok) => (ok ? showToast : showError)(t(ok ? "undoneSitting" : "notSaved"))),
  };
}

/** What a file holds, and how it goes in: added to what's there (the usual), or in place of what's there of its kinds. */
export function useImportDialog(read: StashRead, booked: ReadonlySet<string>) {
  const t = useTranslations("stash");
  const [mode, setMode] = useState<"add" | "replace">("add");
  const counts = countByKind(read.items);
  const kinds = (["thread", "bead", "fabric"] as const).filter((k) => counts[k] > 0);
  const found = kinds.map((k) => t(`found_${k}`, { n: counts[k] })).join(" · ");
  return {
    mode, setMode, kinds, found,
    go: async () => {
      const { ok, undo } = await importStash(read.items, mode, kinds, booked, read.notes);
      showToast(ok ? t("imported", { what: found }) : t("importPartly"), undo ?? undefined);
      return true;
    },
  };
}
