"use client";

import { useTranslations } from "next-intl";
import { Async } from "../common/Async";
import { Button, Card, Waiting } from "../kit";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { PlanSection, UsageCard } from "./UsageCardsView";
import type { useAccountPage } from "./useAccountPage";
import s from "./accountPage.module.css";

/**
 * The page beside the panel, over `useAccountPage`: the room in the account, the plan, deleting the account (asked
 * first, the email typed to confirm).
 */
export function AccountSection({ account }: { account: ReturnType<typeof useAccountPage> }) {
  const t = useTranslations("accountPage");
  const { user, usage, usageFailed, retryUsage, confirming, setConfirming, afterDeleted, deleteAccount } = account;
  if (!user) return null;
  return (
    <>
      <Async data={usage} failed={usageFailed} offline onRetry={retryUsage} errorTitle={t("usageFailed")}
        waiting={<><Waiting className={s.waitRoom} /><Waiting className={s.waitPlan} /></>}>
        {(usage) => <><UsageCard usage={usage} /><PlanSection plan={usage.plan} /></>}
      </Async>
      <Card section tone="danger" icon="trash" title={t("deleteTitle")} className={s.section}>
        <p className={s.why}>{t("deleteHint")}</p>
        <Button variant="dangerText" icon="trash" className={s.delete} onClick={() => setConfirming(true)} testId="account-delete">{t("deleteButton")}</Button>
      </Card>
      {confirming && <DeleteAccountDialog email={user.email} onDelete={deleteAccount} onClose={() => setConfirming(false)} onDeleted={afterDeleted} />}
    </>
  );
}
