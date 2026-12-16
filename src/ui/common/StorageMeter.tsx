"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { roomShare } from "@/core/access/room";
import { cx } from "../kit";
import { useAccountUsage } from "./usage";
import s from "./storage.module.css";

const mb = (bytes: number) => (bytes ? Math.max(0.1, Math.round(bytes / 104857.6) / 10) : 0);

/**
 * The account's storage in one number (SPEC §15.40), in the pages' bar by 👤 — it's the account's, filled from every
 * page (designs and their references, a project's files): how full its closer-to-full limit is — the bar and the
 * percent, what it is on hover. A small bar, amber from
 * 80 %, red when full; the details on hover; it leads to the Account page. Its place is there from the first paint —
 * empty until the number comes — so nothing beside it moves (B65).
 */
export function StorageMeter({ signedIn, className }: { /** False while the session isn't known: its place drawn, nothing read. */ signedIn: boolean; className?: string }) {
  const t = useTranslations("home");
  const usage = useAccountUsage(signedIn);
  if (!usage)
    return (
      <Link href="/account" className={cx(s.storage, className)} data-level="loading" aria-busy="true" aria-label={t("storageLabel")} title={t("storageLabel")} data-testid="home-usage">
        <span className={s.bar} />
        <span className={s.pct} />
      </Link>
    );
  const share = roomShare(usage);
  const level = share >= 1 ? "full" : share >= 0.8 ? "high" : "ok";
  const percent = Math.round(share * 100);
  // offline (or never read here): counted on this device, checked again once back (quick wins QW5)
  const details = t("storageHint", { patterns: usage.patterns, maxPatterns: usage.maxPatterns, photos: mb(usage.bytes), maxPhotos: Math.round(usage.maxBytes / 1048576) }) + (usage.local ? ` ${t("storageLocal")}` : "");
  return (
    <Link href="/account" className={cx(s.storage, className)} data-level={level} title={details} aria-label={`${t("storage", { percent })} — ${details}`} data-testid="home-usage">
      <span className={s.bar}><span style={{ width: `${Math.max(share * 100, 3)}%` }} /></span>
      <span className={s.pct}>{percent}%</span>
    </Link>
  );
}
