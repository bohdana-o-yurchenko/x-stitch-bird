"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { canOpen, onlyRole, pageAt } from "@/core/nav/pages";
import { Link, usePathname } from "@/i18n/navigation";
import { useSession } from "../account/useSession";
import { NotFound } from "../common/NotFound";
import { cx, ui } from "../common/widgets";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { useHomePath, useVisitor } from "./useVisitor";

const Hold = createContext<() => void>(() => {});
/** Keeps the page shown though its person is now signed out (the account was just deleted, and the page says so). */
export const useHoldPage = () => useContext(Hold);

/**
 * Who may open the page (core/nav), asked once for every page of the frame: a page that isn't theirs says why, at its
 * own address — nobody is sent elsewhere. Not known yet: the page, which shows nothing of an account's without one.
 */
export function PageGuard({ onSignIn, children }: { onSignIn: () => void; children: React.ReactNode }) {
  const t = useTranslations("guard");
  const path = usePathname();
  const { isPending } = useSession();
  const who = useVisitor();
  const [held, setHeld] = useState<string | null>(null);
  const hold = useCallback(() => setHeld(path), [path]);
  const id = useMemo(() => pageAt(path), [path]);
  const answer = !id || isPending || held === path ? "yes" : canOpen(id, who);
  if (answer === "signIn")
    return (
      <SignInFirst title={t("signInTitle")} body={t("signInBody")} onSignIn={onSignIn} />
    );
  if (answer === "no") {
    const role = onlyRole(id!);
    // an admins' page (or one switched off) isn't there for anyone else
    // the editor says it in its own words (EditorEntry)
    if (id === "editor") return children;
    return role ? <NotForYou role={role} /> : <NotFound />;
  }
  // stitching's pages show nothing until the roles are known; the account not answering is said
  if (answer === "wait" && onlyRole(id!) === "stitch") return <Waiting>{children}</Waiting>;
  return <Hold value={hold}>{children}</Hold>;
}

const PATIENCE = 4000;

/** The page while the account's answer is awaited; none after a while — says so. */
function Waiting({ children }: { children: React.ReactNode }) {
  const t = useTranslations("guard");
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), PATIENCE);
    return () => clearTimeout(timer);
  }, []);
  if (!late) return children;
  return (
    <Notice testId="account-unreachable" title={t("unreachableTitle")} body={t("unreachableBody")}>
      <button type="button" className={cx(ui.btn, ui.primary)} onClick={() => window.location.reload()}>{t("reload")}</button>
    </Notice>
  );
}

/** Asks to sign in, where the page would be. */
export function SignInFirst({ title, body, onSignIn }: { title: string; body: string; onSignIn: () => void }) {
  const t = useTranslations("guard");
  return (
    <Notice testId="sign-in-first" title={title} body={body}>
      <button type="button" className={cx(ui.btn, ui.primary)} onClick={onSignIn}>{t("signIn")}</button>
    </Notice>
  );
}

/** A page of a role this person doesn't have: which, and the ways on. */
export function NotForYou({ role, title, body }: { role: "design" | "stitch"; title?: string; body?: string }) {
  const t = useTranslations("guard");
  const mainPage = useHomePath();
  return (
    <Notice testId="not-for-you" title={title ?? t(`${role}Title`)} body={body ?? t(`${role}Body`)}>
      <Link href={mainPage} className={cx(ui.btn, ui.primary)}>{t("home")}</Link>
      <Link href="/support" className={ui.btn}>{t("writeToUs")}</Link>
    </Notice>
  );
}

function Notice({ testId, title, body, children }: { testId: string; title: string; body: string; children: React.ReactNode }) {
  return (
    <div className={home.page}>
      <main className={cx(home.main, home.roleOnly)} data-testid={testId}>
        <h1>{title}</h1>
        <p>{body}</p>
        <span className={home.roleButtons}>{children}</span>
      </main>
      <HomeFooter />
    </div>
  );
}
