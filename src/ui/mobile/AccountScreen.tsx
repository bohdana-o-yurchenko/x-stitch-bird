"use client";

import { useTranslations } from "next-intl";
import { Async } from "../common/Async";
import { Facts } from "../common/Facts";
import { Modal } from "../common/widgets";
import { Button, Card, Waiting } from "../kit";
import { APP_VERSION } from "../dialogs/ChangelogDialog";
import { DeleteAccountDialog } from "../account/DeleteAccountDialog";
import { PlanSection, UsageCard } from "../account/UsageCardsView";
import { useAccountPage } from "../account/useAccountPage";
import { useSignOut } from "../account/useSignOut";
import { DeviceSection } from "../common/DeviceSection";
import { EditorLink } from "../nav/EditorLink";
import s from "./mobile.module.css";

/**
 * Account and This device on a phone or tablet (mobile plan 3.4): one column of cards — who is signed in (and Sign out,
 * asked about first while changes wait), the room in the account (the last reading, offline too), the plan, this device
 * (installed or not, the copy kept for offline, whether the browser keeps it), the version, and deleting the account.
 * The laptop's page's own logic (`useAccountPage`).
 */
export function AccountScreen() {
  const t = useTranslations("accountPage");
  const ts = useTranslations("sync");
  const tm = useTranslations("mobile");
  const a = useAccountPage();
  const out = useSignOut();
  if (!a.allowed && !a.deleted) return null;
  if (a.deleted)
    return (
      <section className={s.screen} data-testid="account-deleted">
        <Card><p>{t("deleted")}</p><EditorLink primary /></Card>
      </section>
    );
  const { user } = a;
  return (
    <section className={s.screen} data-testid="account-page">
      {user && (
        <Card title={t("signedInAs")}>
          <Facts rows={[
            { icon: "mail", label: t("email"), value: <span data-testid="account-email">{user.email}</span> },
            !!user.name && { icon: "me", label: t("name"), value: user.name },
            !!a.since && { icon: "cal", label: t("since"), value: <b>{a.since}</b> },
          ]} />
          <Button size="lg" onClick={out.ask} testId="sign-out">{tm("signOut")}</Button>
        </Card>
      )}
      <Async data={a.usage} failed={a.usageFailed} offline onRetry={a.retryUsage} errorTitle={t("usageFailed")} waiting={<><Waiting className={s.waitUsage} /><Waiting className={s.waitPlan} /></>}>
        {(usage) => <><UsageCard usage={usage} /><PlanSection plan={usage.plan} /></>}
      </Async>
      <div id="device" data-testid="device-card"><Card><DeviceSection /></Card></div>
      <Card title={tm("version")}><p className={s.none}>{tm("versionIs", { version: APP_VERSION })}</p></Card>
      {user && (
        <Card title={t("deleteTitle")}>
          <p className={s.none}>{t("deleteHint")}</p>
          <Button variant="danger" size="lg" onClick={() => a.setConfirming(true)} testId="account-delete">{t("deleteButton")}</Button>
        </Card>
      )}
      {a.confirming && user && <DeleteAccountDialog email={user.email} onDelete={a.deleteAccount} onClose={() => a.setConfirming(false)} onDeleted={a.afterDeleted} />}
      {out.waiting > 0 && (
        <Modal icon="cloud" tone="warn" title={ts("signOutTitle", { n: out.waiting })} narrow onClose={out.cancel} buttons={[
          { label: ts("waitForSync"), onClick: out.waitForSync },
          { label: ts("signOutAnyway"), onClick: out.signOut },
        ]}><p>{ts("signOutBody")}</p></Modal>
      )}
    </section>
  );
}
