"use client";

import { useLocale, useTranslations } from "next-intl";
import { CHANGELOG, releasesSince } from "@/core/release/changelog";
import { Modal, ui } from "../common/widgets";
import { formatDate } from "../kit";
import { useWhatsNew } from "./useWhatsNew";

export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? CHANGELOG[0]!.version;

/** Release notes, newest first; `since`: only what is new after that version (shown after an update). */
export function ChangelogDialog({ since, onClose }: { since?: string | null; onClose: () => void }) {
  const t = useTranslations("changelog"), tc = useTranslations("common");
  const locale = useLocale();
  const list = since !== undefined ? releasesSince(since) : [...CHANGELOG];
  const date = (d: string) => formatDate(d, "dayLong", locale);
  return (
    <Modal icon="news" title={t("title")} onClose={onClose} buttons={[{ label: tc("gotIt"), primary: true }]}>
      <p className={ui.hint} style={{ margin: "0 0 14px" }}>{t("current", { version: APP_VERSION })}</p>
      {list.map((r) => (
        <section key={r.version} style={{ marginBottom: 18 }}>
          <h3 style={{ margin: "0 0 6px", fontSize: 15 }}>
            {t("release", { version: r.version })} <span className={ui.hint} style={{ fontWeight: 400 }}>· {date(r.date)}</span>
          </h3>
          <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>
            {(locale === "uk" ? r.uk : r.en).map((line) => <li key={line}>{line}</li>)}
          </ul>
        </section>
      ))}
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
