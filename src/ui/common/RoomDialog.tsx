"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { canAddPattern, type RoomCheck } from "@/core/access/room";
import { checkBytes, checkPattern, room } from "@/editor/room";
import { useRouter } from "@/i18n/navigation";
import { Modal, ui } from "./widgets";

/*
 * No room in the account (SPEC §15.35, quick wins QW5): one dialog wherever something new was about to be added — a
 * pattern (the editor, the patterns page, a project) or a picture or file. Classic (D4): what's full, by how much,
 * what to do; OK, and Manage patterns. Offline it's counted on this device, and says so.
 */

export type RoomRefusal = Extract<RoomCheck, { ok: false }>;

const mb = (bytes: number) => Math.max(1, Math.ceil(bytes / 1048576));

export function RoomDialog({ check, local, onClose }: { check: RoomRefusal; local: boolean; onClose: () => void }) {
  const t = useTranslations("dialogs");
  const router = useRouter();
  const patterns = check.reason === "patterns";
  return (
    <Modal narrow title={t(patterns ? "roomPatternsTitle" : "roomSpaceTitle")} onClose={onClose} testId="room-dialog"
      buttons={[{ label: t("roomManage"), onClick: () => router.push("/patterns") }, { label: t("ok"), primary: true }]}>
      <p data-testid="room-reason" data-reason={check.reason}>
        {patterns ? t("roomPatternsBody", { max: check.max }) : t("roomSpaceBody", { used: mb(check.used), max: mb(check.max), size: mb(check.size ?? 0) })}
      </p>
      {local && <p className={ui.hint}>{t("roomLocal")}</p>}
    </Modal>
  );
}

// ——— on the pages (the editor has its own dialogs: `ed.openDialog({ type: "room" })`) ———

let shown: { check: RoomRefusal; local: boolean } | null = null;
const listeners = new Set<() => void>();
const set = (next: typeof shown) => {
  shown = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Shows the dialog over the page. */
export function showRoom(check: RoomRefusal) {
  set({ check, local: room.get()?.local ?? !navigator.onLine });
}

/**
 * Asked before something new is added from a page: a pattern, or `bytes` more (a picture or a file, `id` its picture
 * id when known). True: go on. False: the dialog says why, and nothing should be made.
 */
export async function ensureRoom(what: "pattern" | { bytes: number; id?: string }): Promise<boolean> {
  const check = what === "pattern" ? await checkPattern() : await checkBytes(what.bytes, what.id);
  if (check.ok) return true;
  showRoom(check);
  return false;
}

/**
 * The same for a new pattern, answered at once from the room as last worked out — for a click that opens a file
 * picker, which must open in the click itself (an await first can lose it). Not worked out yet: go on (the editor
 * asks again before the pattern is made).
 */
export function ensurePatternRoomNow(): boolean {
  const r = room.get();
  const check = r ? canAddPattern(r) : ({ ok: true } as const);
  if (check.ok) return true;
  showRoom(check);
  return false;
}

/** Where the pages show it (next to their toasts). */
export function RoomDialogHost() {
  const now = useSyncExternalStore(subscribe, () => shown, () => null);
  return now ? <RoomDialog check={now.check} local={now.local} onClose={() => set(null)} /> : null;
}
