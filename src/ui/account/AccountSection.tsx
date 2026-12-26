"use client";

import { useTranslations } from "next-intl";
import { Async } from "../common/Async";
import { ui } from "../common/widgets";
import { EditorLink } from "../nav/EditorLink";
import { Button, Card, Waiting } from "../kit";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { PlanCard, UsageCard } from "./UsageCardsView";
import type { useAccountPage } from "./useAccountPage";
import s from "./accountPage.module.css";

/**
 * The account's cards, over `useAccountPage`: who is signed in, the room in the account, the plan, deleting the
 * account (asked first, the email typed to confirm).
 */
export function AccountSection({ account }: { account: ReturnType<typeof useAccountPage> }) {
  const t = useTranslations("accountPage");
  const { user, deleted, usage, usageFailed, retryUsage, since, confirming, setConfirming, afterDeleted, deleteAccount } = account;
  return (
    <>
      {deleted ? (
        <Card className={s.card} testId="account-deleted">
          <p>{t("deleted")}</p>
          <EditorLink primary className={s.linkBtn} />
        </Card>
      ) : !user ? null : (
        <>
          <Card className={s.card}>
            <h2>{t("signedInAs")}</h2>
            <dl className={s.facts}>
              <dt>{t("email")}</dt>
              <dd data-testid="account-email">{user.email}</dd>
              {user.name && (
                <>
                  <dt>{t("name")}</dt>
                  <dd>{user.name}</dd>
                </>
              )}
              {since && (
                <>
                  <dt>{t("since")}</dt>
                  <dd>{since}</dd>
                </>
              )}
            </dl>
          </Card>
          <Async data={usage} failed={usageFailed} onRetry={retryUsage} errorTitle={t("usageFailed")} className={s.cards}
            waiting={<div className={s.cards}><Waiting className={s.waitUsage} /><Waiting className={s.waitPlan} /></div>}>
            {(usage) => <><UsageCard usage={usage} /><PlanCard plan={usage.plan} /></>}
          </Async>
          <Card className={s.card}>
            <h2>{t("deleteTitle")}</h2>
            <p className={ui.hint}>{t("deleteHint")}</p>
            <Button variant="danger" className={s.dangerBtn} onClick={() => setConfirming(true)} testId="account-delete">{t("deleteButton")}</Button>
          </Card>
        </>
      )}
      {confirming && user && <DeleteAccountDialog email={user.email} onDelete={deleteAccount} onClose={() => setConfirming(false)} onDeleted={afterDeleted} />}
    </>
  );
}
