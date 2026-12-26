import type { useTranslations } from "next-intl";
import type { SyncStatus as Status } from "@/editor/sync/engine";
import type { BackfillState } from "@/editor/sync/backfill";
import type { OfflineCopy } from "../install/offline";
import type { IconName } from "../kit";

export type SyncT = ReturnType<typeof useTranslations<"sync">>;

/** The installed app being saved: is it, right now. */
export const saving = (c: OfflineCopy) => c.phase === "saving" && c.total > 0;

/** The account's full read, said: how far it has come. */
export const loadingLabel = (t: SyncT, l: NonNullable<Status["loading"]>) =>
  l.total ? t("loadingLabel", { done: Math.min(l.done, l.total), total: l.total }) : t("loading");

/** The full download is running (or paused) and not finished. */
export const downloading = (b: BackfillState) => (b.phase === "running" || b.phase === "paused") && b.total > 0 && b.done < b.total;

/** A device by what it calls itself, as it is shown: "Mac, Chrome" (kept as "Mac · Chrome"). */
export const deviceWords = (label: string) => label.replace(" · ", ", ");

/** The badge: its sign, a word when something needs a look, and all of it said (its hint, its name). `time`: how a time is said. */
export function badgeWords(t: SyncT, time: (at: number) => string, { state, status, waiting, update, down, copy }: { state: string; status: Status; waiting: number; update: boolean; down: BackfillState; copy: OfflineCopy }): { icon: IconName; word: string | null; label: string } {
  if (state === "offline") return waiting ? { icon: "offline", word: t("waitingN", { n: waiting }), label: t("offlineWaiting", { n: waiting }) } : { icon: "offline", word: t("offline"), label: t("offline") };
  const wrong = state === "notSynced" ? t("notSynced", { n: waiting })
    : state === "attention" ? (status.stopped ? t(status.stopped === "session" ? "signInAgain" : "updateApp") : t("problemsN", { n: status.problems })) : null;
  if (wrong) return { icon: "warn", word: wrong, label: wrong };
  // nothing wrong: a new version waiting, or a question about the download, still says so
  if (update) return { icon: "retry", word: t("update"), label: t("fresh") };
  if (down.asking !== undefined) return { icon: "image", word: t("picturesAsk"), label: t("picturesTip") };
  // the account being read in full (first, or after a reset): nothing shows on the pages until it's here — its bar under
  // the sign (no word: the slot never grows for it) and the label say how far it has come
  const label = status.loading ? loadingLabel(t, status.loading)
    : saving(copy) ? t(copy.update ? "savingUpdate" : "savingApp", { done: copy.done, total: copy.total })
    : downloading(down) ? t("downloading", { done: down.done, total: down.total })
    : state === "syncing" ? t("syncing")
    : status.lastSynced ? t("syncedAt", { time: time(status.lastSynced) }) : t("synced");
  return { icon: "cloud", word: null, label };
}
