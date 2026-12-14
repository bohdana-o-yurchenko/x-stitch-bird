"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { PLAN_LIMITS } from "@/core/access/access";
import { createLibrary } from "@/editor/library";
import { readUsage, useAccountUsage, type RoomNow } from "../common/usage";
import { Async } from "../common/Async";
import { Link, useRouter } from "@/i18n/navigation";
import { Modal, cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import { useHoldPage } from "../nav/PageGuard";
import { EditorLink } from "../nav/EditorLink";
import { authClient } from "./authClient";
import { useSignedInOnly } from "./useSignedInOnly";
import home from "../home/home.module.css";
import s from "./accountPage.module.css";
import { Button, Card, CardSkeleton, Field, TextField } from "../kit";
import { showToast } from "../common/PageToast";

/** The page's sections, in the side navigation (more to come: preferences, profile…). */
const SECTIONS = ["account"] as const;

/**
 * The account page (SPEC §15.38), like most apps' settings: sections in a navigation on the left, the chosen one on
 * the right. For now one section, Account: who is signed in, and deleting the account (asked first, the email typed
 * to confirm).
 */
export default function AccountApp() {
  const t = useTranslations("accountPage");
  const locale = useLocale();
  const router = useRouter();
  const lib = useMemo(() => createLibrary(), []);
  const [deleted, setDeleted] = useState(false);
  const { session, allowed } = useSignedInOnly();
  const hold = useHoldPage();
  const u = session?.user;
  const user = u ? { id: u.id, email: u.email, ...(u.name ? { name: u.name } : {}) } : null;
  const [confirming, setConfirming] = useState(false);
  const signedIn = !!u;
  useEffect(() => lib.setSignedIn(signedIn), [lib, signedIn]);
  // the room as this device knows it (quick wins QW5): the last reading kept here, offline too; never read here and
  // offline — said, with Try again
  const room = useAccountUsage(signedIn);
  const usage = room && room.checked !== null ? room : null;
  const usageFailed = !!room && room.checked === null && room.readFailed;
  const since = u?.createdAt ? new Date(u.createdAt).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" }) : null;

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
              <Async data={usage} failed={usageFailed} onRetry={() => readUsage(true)} errorTitle={t("usageFailed")} className={s.cards}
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
          onDelete={(typed) => lib.deleteAccount(typed)}
          onClose={() => setConfirming(false)}
          onDeleted={() => {
            setConfirming(false);
            setDeleted(true);
            // signed out now, the page stays to say so
            hold();
            // the session went with the account; the page and its bar learn it
            void authClient.signOut().catch(() => {}).finally(() => router.refresh());
          }}
        />
      )}
    </div>
  );
}

/** Deleting the account can't be undone: the user types the account's email to confirm (SPEC §15.38). */
function DeleteAccountDialog({ email, onDelete, onClose, onDeleted }: { email: string; onDelete: (typed: string) => Promise<boolean>; onClose: () => void; onDeleted: () => void }) {
  const t = useTranslations("accountPage");
  const td = useTranslations("dialogs");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const matches = typed.trim().toLowerCase() === email.trim().toLowerCase();
  const go = async () => {
    setBusy(true);
    setFailed(false);
    const ok = await onDelete(typed.trim());
    setBusy(false);
    if (ok) onDeleted();
    else {
      setFailed(true);
      showToast(t("failed"));
    }
    return false as const;
  };
  return (
    <Modal title={t("confirmTitle")} onClose={() => !busy && onClose()} buttons={[{ label: td("cancel"), disabled: busy }, { label: busy ? t("deleting") : t("confirmButton"), danger: true, disabled: !matches || busy, onClick: go }]}>
      <p style={{ marginTop: 0 }}>{t.rich("confirmBody", { email, b: (c) => <b>{c}</b> })}</p>
      <Field label={t("confirmLabel")}>
        {(ids) => <TextField id={ids.id} type="email" maxLength={254} autoComplete="off" autoFocus value={typed} onChange={setTyped} placeholder={email} error={failed} testId="account-delete-email" />}
      </Field>
    </Modal>
  );
}

const NEARLY_FULL = 0.8;
const mb = (bytes: number) => (bytes ? Math.max(0.1, Math.round(bytes / 104857.6) / 10) : 0);

/**
 * What the account holds against its limits (SPEC §15.38, BACKLOG B62): the patterns as a bar, and the space as one
 * bar split by what takes it — references, then projects' photos and pattern files. Amber from 80 %, red when full,
 * with what to do about it — and, near full, more room with Pro.
 */
function UsageCard({ usage }: { usage: RoomNow }) {
  const t = useTranslations("accountPage");
  const locale = useLocale();
  const maxMb = Math.round(usage.maxBytes / 1048576);
  // what only projects take, as last read; the rest is the patterns' — with what's on its way from here
  const files = Math.min(usage.projectFiles ?? 0, usage.bytes), refs = usage.bytes - files;
  const patternShare = Math.min(1, usage.patterns / usage.maxPatterns), spaceShare = Math.min(1, usage.bytes / usage.maxBytes);
  const time = usage.checked ? new Date(usage.checked).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
  const level = (share: number) => (share >= 1 ? "full" : share >= NEARLY_FULL ? "high" : "ok");
  const nearlyFull = patternShare >= NEARLY_FULL || spaceShare >= NEARLY_FULL;
  const width = (bytes: number) => `${Math.min(100, Math.max((bytes / usage.maxBytes) * 100, bytes ? 1 : 0))}%`;
  const spaceText = t("usageOfMb", { n: mb(usage.bytes), max: maxMb });
  return (
    <Card className={s.card} testId="account-space">
      {/* when it was read, beside the title: going offline changes its words, not the card's height (B65) */}
      <div className={s.cardHead}>
        <h2>{t("usageTitle")}</h2>
        <span className={cx(ui.hint, s.checked)} data-testid="account-space-checked">{usage.local ? t("usageLocal", { time }) : t("usageChecked", { time })}</span>
      </div>
      <div className={s.meter} data-level={level(spaceShare)} data-testid="account-space-photos">
        <div className={s.meterHead}>
          <span>{t("usageSpace")}</span>
          <span className={s.meterValue}>{spaceText}</span>
        </div>
        <div className={cx(s.meterTrack, s.meterSplit)} role="progressbar" aria-label={t("usageSpace")} aria-valuemin={0} aria-valuemax={usage.maxBytes} aria-valuenow={usage.bytes} aria-valuetext={spaceText}>
          <div className={s.meterFill} style={{ width: width(refs) }} />
          {files > 0 && <div className={cx(s.meterFill, s.meterFill2)} style={{ width: width(files) }} />}
        </div>
        <div className={s.legend}>
          <span><i className={s.key} />{t("usageReferences", { n: mb(refs) })}</span>
          <span><i className={cx(s.key, s.key2)} />{t("usageProjectFiles", { n: mb(files) })}</span>
        </div>
      </div>
      <div className={s.meter} data-level={level(patternShare)} data-testid="account-space-patterns">
        <div className={s.meterHead}>
          <span>{t("usagePatterns")}</span>
          <span className={s.meterValue}>{t("usageOf", { n: usage.patterns, max: usage.maxPatterns })}</span>
        </div>
        <div className={s.meterTrack} role="progressbar" aria-label={t("usagePatterns")} aria-valuemin={0} aria-valuemax={usage.maxPatterns} aria-valuenow={usage.patterns}>
          <div className={s.meterFill} style={{ width: `${Math.max(patternShare * 100, usage.patterns ? 1.5 : 0)}%` }} />
        </div>
      </div>
      <p className={cx(ui.hint, nearlyFull && s.meterWarn)} data-testid="account-space-hint">
        {nearlyFull && <b>{t("usageNearlyFull")} </b>}
        {t("usageHint")}
        {nearlyFull && usage.plan !== "pro" && <> <a href="#plan" className={s.more} data-testid="more-space">{t("moreSpace")}</a></>}
      </p>
    </Card>
  );
}

/** Free and Pro side by side (BACKLOG B62): the same app, Pro gives more room. Payments come later. */
function PlanCard({ plan }: { plan: "free" | "pro" }) {
  const t = useTranslations("accountPage");
  const plans = [
    { id: "free", lines: [t("planPatterns", { n: PLAN_LIMITS.free.patterns }), t("planSpace", { n: Math.round(PLAN_LIMITS.free.photos / 1048576) }), t("planEverything")] },
    { id: "pro", lines: [t("planPatterns", { n: PLAN_LIMITS.pro.patterns }), t("planSpaceGb", { n: Math.round(PLAN_LIMITS.pro.photos / 1073741824) }), t("planEverything")] },
  ] as const;
  return (
    <Card className={s.card} id="plan" testId="account-plan">
      <h2>{t("planTitle")}</h2>
      <p className={ui.hint}>{t("planHint")}</p>
      <div className={s.plans}>
        {plans.map((p) => (
          <div key={p.id} className={cx(s.plan, plan === p.id && s.planOn)} data-testid={`plan-${p.id}`}>
            <div className={s.planHead}>
              <b>{t(`plan_${p.id}`)}</b>
              {plan === p.id && <span className={s.planMark}>{t("planYours")}</span>}
            </div>
            <ul className={s.planLines}>{p.lines.map((l) => <li key={l}>{l}</li>)}</ul>
            {p.id === "pro" && plan !== "pro" && <p className={s.planSoon}>{t("planSoon")}</p>}
          </div>
        ))}
      </div>
    </Card>
  );
}
