"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { roomLevel, roomShare } from "@/core/access/room";
import { cx, Meter } from "../kit";
import { useAccountUsage } from "./usage";
import s from "./storage.module.css";
import { mb } from "@/core/text/bytes";


/**
 * The account's storage in one number (SPEC §15.40), in the pages' bar by 👤 — it's the account's, filled from every
 * page (designs and their references, a project's files): how full its closer-to-full limit is — the bar and the
 * percent, what it is on hover. Only when nearly full (over 75 %, `roomLevel`): amber, red when full; under that it's
 * on the Account page alone, where it leads. It stands first after the bar's free space, so coming in it moves nothing (B65).
 */
export function StorageMeter({ signedIn, className }: { /** False while the session isn't known: nothing read. */ signedIn: boolean; className?: string }) {
  const t = useTranslations("home");
  const usage = useAccountUsage(signedIn);
  if (!usage) return null;
  const share = roomShare(usage), level = roomLevel(share);
  if (level === "ok") return null;
  const percent = Math.round(share * 100);
  // offline (or never read here): counted on this device, checked again once back (quick wins QW5)
  const details = t("storageHint", { patterns: usage.patterns, maxPatterns: usage.maxPatterns, photos: mb(usage.bytes), maxPhotos: mb(usage.maxBytes) }) + (usage.local ? ` ${t("storageLocal")}` : "");
  return (
    <Link href="/account" className={cx(s.storage, className)} data-level={level} title={details} aria-label={`${t("storage", { percent })} — ${details}`} data-testid="home-usage">
      <Meter className={s.bar} size="thin" limit label={t("storage", { percent })} value={percent} />
      <span className={s.pct}>{percent}%</span>
    </Link>
  );
}
