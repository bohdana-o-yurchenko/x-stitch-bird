"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button, Meter, Tag } from "../kit";
import { DeviceRow } from "./DeviceRow";
import { deviceLabel } from "@/editor/sync/account";
import { deviceWords } from "./syncWords";
import d from "./device.module.css";
import { inAppWindow, installWay, promptInstall, watchInstall } from "../install/install";
import { useFormFactor } from "../hooks/useFormFactor";
import { NO_COPY, offlineCopy, retrySave } from "../install/offline";
import { APP_VERSION } from "../dialogs/ChangelogDialog";

const noWatch = () => () => {};

/**
 * This device (quick wins QW6), in the sync panel and in Account: the app installed here or not — installed, the copy kept
 * for offline (saved, saving n of all, or failed — Try again); not, Install (the browser's prompt), or this browser's
 * own steps, or why it can't. Drawn whole at once: the prompt arriving later only enables Install (B65).
 */
export function DeviceSection({ className }: { className?: string }) {
  const t = useTranslations("install");
  const tc = useTranslations("common");
  const ts = useTranslations("sync");
  const way = useSyncExternalStore(watchInstall, installWay, () => null);
  const app = useSyncExternalStore(watchInstall, inAppWindow, () => false);
  const copy = useSyncExternalStore(offlineCopy.subscribe, offlineCopy.get, () => NO_COPY);
  const label = deviceWords(useSyncExternalStore(noWatch, deviceLabel, () => ""));
  const [asking, setAsking] = useState(false);
  const installed = app || copy.phase !== "none";
  const form = useFormFactor();
  const size = form === "laptop" ? "md" : "lg";
  const b = (c: ReactNode) => <b>{c}</b>;
  const saving = ts(copy.update ? "savingUpdate" : "savingApp", { done: copy.done, total: copy.total });
  return (
    <section className={className} data-testid="device-section">
      <DeviceRow name={t("cardTitle")} note={label} heading
        end={<Tag tone={installed ? "success" : undefined} testId="device-tag">{t(installed ? "tagInstalled" : "tagBrowser")}</Tag>} />
      <div className={d.body}>
        {installed ? (
          copy.phase === "saving" && copy.total > 0 ? (
            <div className={d.saving}>
              <span aria-hidden>{saving}</span>
              <Meter progress value={copy.done} max={copy.total} label={saving} testId="device-saving" />
            </div>
          ) : copy.phase === "failed" ? (
            <div className={d.failed}>
              <p>{ts("appSaveFailed")}</p>
              <Button icon="retry" size={size} onClick={() => retrySave()} testId="device-retry">{tc("tryAgain")}</Button>
            </div>
          ) : (
            <p data-testid="device-installed">{t(copy.phase === "saved" ? "savedHere" : "openedAsApp")}{app && ` ${t("versionHere", { version: APP_VERSION })}`}</p>
          )
        ) : (
          <>
            <p>{way ? t("offlineIfInstalled") : t(form === "laptop" ? "notHere" : "notHerePhone")}{way && way !== "prompt" && <> {t.rich(way === "chromium" && form !== "laptop" ? "chromiumPhone" : way, { b })}</>}</p>
            {way !== null && way !== "safari" && (
              <Button variant="primary" icon="download" wide size={size} busy={asking} disabled={way !== "prompt"} testId="device-install" className={d.install}
                onClick={() => {
                  setAsking(true);
                  void promptInstall().finally(() => setAsking(false));
                }}>
                {t("installApp")}
              </Button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
