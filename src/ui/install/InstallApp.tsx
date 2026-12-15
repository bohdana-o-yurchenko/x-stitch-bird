"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Modal, ui, type MenuItem } from "../common/widgets";
import { Button, Progress, Tag, cx } from "../kit";
import { Icon } from "../common/Icon";
import { deviceLabel } from "@/editor/sync/account";
import d from "./device.module.css";
import { inAppWindow, installWay, promptInstall, watchInstall, type InstallWay } from "./install";
import { useFormFactor } from "../hooks/useFormFactor";
import { NO_COPY, offlineCopy, retrySave } from "./offline";
import { APP_VERSION } from "../dialogs/ChangelogDialog";

/**
 * ☰ ▸ Install the app… (SPEC §15.50), on laptops in a browser that can: the item, and the dialog it opens (kept out
 * of the menu, which closes). Neither on phones and tablets, nor in the app's own window.
 */
export function useInstallApp(): [MenuItem | null, ReactNode] {
  const t = useTranslations("install");
  const way = useSyncExternalStore(watchInstall, installWay, () => null);
  const [open, setOpen] = useState(false);
  const item: MenuItem | null = way && { id: "install", label: t("menu"), hint: t("menuHint"), onClick: () => setOpen(true) };
  return [item, open && way ? <InstallDialog way={way} onClose={() => setOpen(false)} /> : null];
}

function InstallDialog({ way, onClose }: { way: InstallWay; onClose: () => void }) {
  const t = useTranslations("install");
  const d = useTranslations("dialogs");
  const buttons =
    way === "prompt"
      ? [{ label: d("cancel") }, { label: t("install"), primary: true, onClick: () => promptInstall() }]
      : [{ label: d("close"), primary: true }];
  return (
    <Modal title={t("title")} onClose={onClose} buttons={buttons}>
      <InstallWords way={way} />
    </Modal>
  );
}

/** What installing gives, and — without the browser's prompt — how to do it in this browser. */
function InstallWords({ way }: { way: InstallWay | null }) {
  const t = useTranslations("install");
  const form = useFormFactor();
  const b = (c: ReactNode) => <b>{c}</b>;
  return (
    <div data-testid="install-app">
      <p>{t("what")}</p>
      <p>{t.rich("internet", { b })}</p>
      {way && way !== "prompt" && <p className={ui.hint}>{t.rich(way === "chromium" && form !== "laptop" ? "chromiumPhone" : way, { b })}</p>}
      {!way && <p className={ui.hint}>{t(form === "laptop" ? "notHere" : "notHerePhone")}</p>}
    </div>
  );
}

/**
 * This device (quick wins QW6), at the foot of the sync panel: the app installed here or not — installed, the copy kept
 * for offline (saved, saving n of all, or failed — Try again); not, Install (the browser's prompt), or this browser's
 * own steps, or why it can't. Drawn whole at once: the prompt arriving later only enables Install (B65).
 */
export function DeviceSection({ className, footer }: { className?: string; footer?: ReactNode }) {
  const t = useTranslations("install");
  const tc = useTranslations("common");
  const ts = useTranslations("sync");
  const way = useSyncExternalStore(watchInstall, installWay, () => null);
  const app = useSyncExternalStore(watchInstall, inAppWindow, () => false);
  const copy = useSyncExternalStore(offlineCopy.subscribe, offlineCopy.get, () => NO_COPY);
  const label = useSyncExternalStore(noWatch, deviceLabel, () => "");
  const [asking, setAsking] = useState(false);
  const installed = app || copy.phase !== "none";
  const form = useFormFactor();
  const b = (c: ReactNode) => <b>{c}</b>;
  return (
    <section className={cx(d.section, className)} data-testid="device-section">
      <DeviceRow name={t("cardTitle")} label={label} heading
        end={<Tag tone={installed ? "success" : undefined} testId="device-tag">{t(installed ? "tagInstalled" : "tagBrowser")}</Tag>} />
      <div className={d.body}>
        {installed ? (
          copy.phase === "saving" && copy.total > 0 ? (
            <Progress size="sm" value={copy.done} max={copy.total} label={ts(copy.update ? "savingUpdate" : "savingApp", { done: copy.done, total: copy.total })} testId="device-saving" />
          ) : copy.phase === "failed" ? (
            <p className={ui.hint}>
              {ts("appSaveFailed")} <Button size="sm" variant="ghost" onClick={() => retrySave()} testId="device-retry">{tc("tryAgain")}</Button>
            </p>
          ) : (
            <p className={ui.hint} data-testid="device-installed">{t(copy.phase === "saved" ? "savedHere" : "openedAsApp")}{app && ` ${t("versionHere", { version: APP_VERSION })}`}</p>
          )
        ) : (
          <>
            <p className={ui.hint}>{way ? t("offlineIfInstalled") : t(form === "laptop" ? "notHere" : "notHerePhone")}</p>
            {way !== null && way !== "safari" && (
              <Button variant="primary" busy={asking} disabled={way !== "prompt"} testId="device-install" className={d.install}
                onClick={() => {
                  setAsking(true);
                  void promptInstall().finally(() => setAsking(false));
                }}>
                {!asking && <Icon name="download" size={16} />}
                {t("installApp")}
              </Button>
            )}
            {way && way !== "prompt" && <p className={cx(ui.hint, d.steps)}>{t.rich(way === "chromium" && form !== "laptop" ? "chromiumPhone" : way, { b })}</p>}
          </>
        )}
      </div>
      {footer && <div className={d.footer}>{footer}</div>}
    </section>
  );
}

const noWatch = () => () => {};

/** A phone or a tablet by what it calls itself ("iPhone · Safari"), else a computer. */
export const deviceIcon = (label: string) => (/^(iPhone|iPad|Android)\b/.test(label) ? "phone" : "device");

/** One device: its icon in a round, its name, a line under it (what it calls itself, when it synced), and what sits at its end. */
export function DeviceRow({ name, label, end, heading }: { name: string; label?: ReactNode; end?: ReactNode; heading?: boolean }) {
  const Name = heading ? "h3" : "span";
  return (
    <div className={d.row}>
      <span className={d.icon} aria-hidden><Icon name={deviceIcon(heading && typeof label === "string" ? label : name)} size={16} /></span>
      <span className={d.text}>
        <Name className={d.name}>{name}</Name>
        {label && <span className={d.label}>{label}</span>}
      </span>
      {end && <span className={d.end}>{end}</span>}
    </div>
  );
}
