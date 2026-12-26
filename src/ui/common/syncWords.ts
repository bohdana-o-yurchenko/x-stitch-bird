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

/** The badge's sign for a state: a cloud when all is on the server. */
export const syncIcon = (state: string): IconName =>
  state === "offline" ? "offline" : state === "attention" || state === "notSynced" ? "warn" : state === "syncing" || state === "loading" ? "sync" : "cloud";
