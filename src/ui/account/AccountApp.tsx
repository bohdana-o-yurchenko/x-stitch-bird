"use client";

import { useTranslations } from "next-intl";
import { Async } from "../common/Async";
import { Link } from "@/i18n/navigation";
import { ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { EditorLink } from "../nav/EditorLink";
import { useAccountPage } from "./useAccountPage";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { PlanCard, UsageCard } from "./UsageCards";
import home from "../home/home.module.css";
import s from "./accountPage.module.css";
import { Button, Card, CardSkeleton } from "../kit";

/** The page's sections, in the side navigation (more to come: preferences, profile…). */
const SECTIONS = ["account"] as const;

/**
 * The account page (SPEC §15.38), like most apps' settings: sections in a navigation on the left, the chosen one on
 * the right. For now one section, Account: who is signed in, and deleting the account (asked first, the email typed
 * to confirm).
 */
export default function AccountApp() {
  const t = useTranslations("accountPage");
  const { user, allowed, deleted, confirming, setConfirming, usage, usageFailed, retryUsage, since, afterDeleted, deleteAccount } = useAccountPage();

  if (!allowed && !deleted) return null;
  return (
    <div className={home.page}>
      <div className={s.layout}>
        <nav className={s.nav} aria-label={t("nav")}>
          {SECTIONS.map((id) => (
            <Link key={id} href="/account" className={s.navItem} aria-current="page">{t(id)}</Link>
          ))}
        </nav>
        <main className={s.content} data-testid="account-page">
          <h1 className={s.title}>{t("account")}</h1>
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
                skeleton={<div className={s.cards}><CardSkeleton height={232} className={s.skelUsage} /><CardSkeleton height={217} className={s.skelPlan} /></div>}>
                {(usage) => <><UsageCard usage={usage} /><PlanCard plan={usage.plan} /></>}
              </Async>
              <Card tone="danger" className={s.card}>
                <h2>{t("deleteTitle")}</h2>
                <p className={ui.hint}>{t("deleteHint")}</p>
                <Button variant="danger" className={s.dangerBtn} onClick={() => setConfirming(true)} testId="account-delete">{t("deleteButton")}</Button>
              </Card>
            </>
          )}
        </main>
      </div>
      <HomeFooter />
      {confirming && user && (
        <DeleteAccountDialog
          email={user.email}
          onDelete={deleteAccount}
          onClose={() => setConfirming(false)}
          onDeleted={afterDeleted}
        />
      )}
    </div>
  );
}
