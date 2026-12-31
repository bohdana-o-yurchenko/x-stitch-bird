"use client";

import { useLocale, useTranslations } from "next-intl";
import { CHANGELOG, releasesSince } from "@/core/release/changelog";
import { Modal } from "../common/widgets";
import { formatDate } from "../kit";
import { usePageNews, useWhatsNew } from "./useWhatsNew";
import s from "./changelog.module.css";

export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? CHANGELOG[0]!.version;

/** Release notes, newest first; `since`: only what is new after that version (shown after an update). */
export function ChangelogDialog({ since, onClose }: { since?: string | null; onClose: () => void }) {
  const t = useTranslations("changelog"), tc = useTranslations("common");
  const locale = useLocale();
  const list = since !== undefined ? releasesSince(since) : [...CHANGELOG];
  const date = (d: string) => formatDate(d, "dayLong", locale);
  return (
    <Modal icon="news" testId="whats-new" title={t("title")} onClose={onClose} buttons={[{ label: tc("gotIt"), primary: true }]}>
      <p className={s.current}>{t("current", { version: APP_VERSION })}</p>
      <div className={s.list}>
        {list.map((r) => (
          <section key={r.version}>
            <h3>
              {t("release", { version: r.version })} <span>{date(r.date)}</span>
            </h3>
            <ul>
              {(locale === "uk" ? r.uk : r.en).map((line) => <li key={line}>{line}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}

/**
 * Opens "What's new" once after an update, when nothing else is on screen. Brand-new users get the intro guide
 * instead (they only start counting from the current version).
 */
export function WhatsNewOnUpdate() {
  useWhatsNew(APP_VERSION);
  return null;
}

/** The same on every page but the editor, for someone signed in: the pages' frames hold it. */
export function WhatsNewOnPage() {
  const { open, close } = usePageNews(APP_VERSION);
  return open && <ChangelogDialog since={open.since} onClose={close} />;
}
