"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import type { AttachedPhoto, Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { showToast } from "../common/PageToast";

export type DesignDialogProps = { p: PatternSummary; lib: Library; onClose: () => void; onDone: () => void };

export function useRenameDesign({ p, lib, onDone }: DesignDialogProps) {
  const [name, setName] = useState(p.name);
  const save = async () => {
    if (await lib.rename(p, name)) onDone();
  };
  return { name, setName, save };
}

/** The pattern's photos, and taking some of them off. */
export function useDesignPhotos({ p, lib, onDone }: DesignDialogProps) {
  const [list, setList] = useState<AttachedPhoto[] | null>(null);
  useEffect(() => {
    let live = true;
    void lib.photos(p).then((l) => live && setList(l));
    return () => {
      live = false;
    };
  }, [lib, p]);
  // the pictures' object URLs go with the dialog
  useEffect(() => () => list?.forEach((x) => x.url && URL.revokeObjectURL(x.url)), [list]);
  const remove = async (keys: string[]) => {
    await lib.removePhotos(p, keys);
    setList((l) => l?.filter((x) => !keys.includes(x.key)) ?? null);
    onDone();
  };
  const total = (list ?? []).reduce((a, x) => a + x.bytes, 0);
  return { list, total, remove };
}

/** Delete, and delete after keeping it as a file. */
export function useDeleteDesign({ p, lib, onDone }: DesignDialogProps) {
  const t = useTranslations("home");
  const remove = async () => {
    const undo = await lib.remove(p.id);
    onDone();
    showToast(t("deletedToast", { name: p.name }), undo ? async () => { const ok = await undo(); onDone(); return ok; } : undefined);
  };
  const downloadAndRemove = async () => {
    if (await lib.downloadXbird(p)) await remove();
  };
  return { remove, downloadAndRemove };
}
