"use client";

import type { MouseEvent } from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, useRouter } from "@/i18n/navigation";
import { showError } from "../common/PageToast";
import { ensureRoom } from "../common/RoomDialog";
import type { MenuItem } from "../common/widgets";
import { useRole } from "../account/useRole";

/** What every action on a saved design takes. */
export type DesignActions = { lib: Library; signedIn: boolean; onChanged: () => void; onNotice: (text: string) => void };
export type DesignProps = DesignActions & { p: PatternSummary; onlyHere: boolean };
export type DesignMenuProps = DesignProps & { isCurrent?: boolean };

export const openHref = (p: PatternSummary) => ({ pathname: EDITOR, query: { open: p.id } });

/**
 * Opening a pattern (quick wins QW4): offline, one not on this device isn't opened — the editor would have nothing to
 * show — it's said instead, and the list stays. Online, the link as it is. `e`: the link's click (none: a menu item).
 */
export function useOpenDesign(lib: Library) {
  const router = useRouter();
  const t = useTranslations("home");
  return (p: PatternSummary) => (e?: MouseEvent<HTMLAnchorElement>) => {
    if (navigator.onLine) {
      if (!e) router.push(openHref(p));
      return;
    }
    e?.preventDefault();
    void lib.openable(p.id).then((ok) => (ok ? router.push(openHref(p)) : showError(t("notOnDevice"))));
  };
}

/** A design's ⋯: its items, and which of its dialogs is open. */
export function useDesignMenu({ p, lib, signedIn, onlyHere, isCurrent = false, onChanged, onNotice }: DesignMenuProps) {
  const stitch = useRole("stitch");
  const t = useTranslations("home");
  const router = useRouter();
  const open = useOpenDesign(lib);
  const [dialog, setDialog] = useState<null | "rename" | "photos" | "delete">(null);
  const download = async () => {
    if (!(await lib.downloadXbird(p))) onNotice(t("downloadFailed"));
  };
  const duplicate = async () => {
    if (signedIn && !(await ensureRoom("pattern"))) return;
    const name = t("copyName", { name: p.name });
    const r = await lib.duplicate(p, name);
    if (!r) return onNotice(t("downloadFailed"));
    onNotice(r.limit ? t("copyNotInAccount", { max: r.limit }) : t("copied", { name }));
    onChanged();
  };
  const keep = async () => {
    const r = await lib.moveToAccount([p.id]);
    if (r.limit) onNotice(t("accountFull", { max: r.limit }));
    onChanged();
  };
  const items: MenuItem[] = [
    ...(isCurrent ? [] : [{ label: t("openIt"), icon: "link" as const, onClick: () => open(p)() }, "-" as const]),
    ...(stitch === "use" ? [{ label: t("startProject"), icon: "hoop" as const, onClick: () => router.push(`/projects?new=${encodeURIComponent(p.id)}`) }, "-" as const] : []),
    { label: t("download"), icon: "download", onClick: () => void download() },
    { label: t("rename"), icon: "edit", onClick: () => setDialog("rename") },
    ...(signedIn ? [{ label: t("duplicate"), icon: "duplicate" as const, onClick: () => void duplicate() }] : []),
    { label: t("photos"), icon: "image", onClick: () => setDialog("photos") },
    ...(onlyHere ? [{ label: t("keepInAccount"), icon: "cloud" as const, onClick: () => void keep() }] : []),
    ...(signedIn ? ["-" as const, { label: t("delete"), icon: "trash" as const, danger: true, onClick: () => setDialog("delete") }] : []),
  ];
  return { items, dialog, closeDialog: () => setDialog(null) };
}
