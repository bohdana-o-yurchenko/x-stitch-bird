"use client";

import { useEffect, useState } from "react";
import { accountUsage, type AccountUsage } from "@/editor/library";
import { useTranslations } from "next-intl";
import { cx, Dropdown, ui } from "../common/widgets";
import { SignInDialog } from "./SignInDialog";
import { useEditor, useEditorState } from "../hooks/editor";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "./authClient";
import { useSession } from "./useSession";
import s from "./account.module.css";

/**
 * The account, in the header (SPEC §15.23): "Sign in" opens the sign-in dialog — Google, or a code sent by email
 * (the first sign-in makes the account). Signed in: the email, and Sign out. Signing in and out tells the editor,
 * so saved patterns also go to the account.
 */
export function AccountButton() {
  const ed = useEditor();
  const { data: session, isPending } = useSession();
  const user = useEditorState((st) => st.account);
  const open = useEditorState((st) => st.signInOpen);
  const setOpen = (on: boolean) => ed.store.setState({ signInOpen: on });

  useEffect(() => {
    if (isPending) return;
    const u = session?.user;
    ed.setAccount(u ? { id: u.id, email: u.email, ...(u.name ? { name: u.name } : {}) } : null);
  }, [ed, session, isPending]);

  if (isPending) return <AccountSkeleton />;
  return (
    <AccountMenu
      user={user}
      signInOpen={open}
      setSignInOpen={setOpen}
      onSignedIn={(email) => ed.toast("account.signedIn", { email })}
      beforeLeave={() => ed.flush()}
      beforeSignOut={() => ed.prepareSignOut()}
      onSignedOut={() => {
        ed.setAccount(null);
        ed.toast("account.signedOut");
      }}
    />
  );
}

/**
 * Until the session is known: a quiet placeholder of the size of what will come — the avatar when this browser was
 * signed in last time (accountHint), else Sign in — so nothing beside it moves when it comes.
 */
export function AccountSkeleton() {
  const t = useTranslations("account");
  return (
    <span className={s.skeleton} aria-hidden="true" data-testid="account-skeleton">
      <span className={s.skeletonAvatar} />
      <span className={cx(ui.btn, ui.ghost, s.skeletonSignIn)}>{t("signIn")}</span>
    </span>
  );
}

const PAGE_LABEL = { patterns: "myPatterns", threads: "myThreads", beads: "myBeads", fabrics: "myFabrics", account: "account" } as const;

/** "Sign in", or signed in: the initial, with the email and Sign out. Shared by the editor and the patterns page. */
export function AccountMenu({ user, signInOpen, setSignInOpen, onSignedIn, beforeSignOut, onSignedOut, beforeLeave }: {
  user: { email: string; name?: string } | null;
  signInOpen: boolean;
  setSignInOpen: (on: boolean) => void;
  onSignedIn?: (email: string) => void;
  /** Runs first (the account's patterns leave this browser). */
  beforeSignOut?: () => Promise<unknown>;
  onSignedOut?: () => void;
  /** Runs before leaving for another page (the editor saves first). */
  beforeLeave?: () => void;
}) {
  const t = useTranslations("account");
  const router = useRouter();
  const go = (page: string) => {
    beforeLeave?.();
    router.push(`/${page}`);
  };
  const [usage, setUsage] = useState<AccountUsage | null>(null);
  // what the account holds against its limits (SPEC §15.35): read on sign-in, and again as the menu opens
  const email = user?.email;
  const readUsage = () => void accountUsage().then(setUsage);
  useEffect(() => {
    if (!email) return;
    let live = true;
    void accountUsage().then((u) => live && setUsage(u));
    return () => void (live = false);
  }, [email]);
  if (!user)
    return (
      <>
        <button type="button" className={cx(ui.btn, ui.ghost)} data-testid="sign-in" onClick={() => setSignInOpen(true)}>{t("signIn")}</button>
        {signInOpen && <SignInDialog onClose={() => setSignInOpen(false)} onSignedIn={onSignedIn} />}
      </>
    );
  const initial = (user.name || user.email).trim()[0]?.toUpperCase() ?? "?";
  return (
    <span data-testid="account">
      <Dropdown
        className={s.avatarBtn}
        label={<span className={s.avatar} title={user.email} aria-label={t("menu", { email: user.email })} onPointerDown={readUsage}>{initial}</span>}
        items={[
          { label: user.email, hint: t("signedInHint"), onClick: () => {} },
          ...(usage ? [{ id: "usage", node: <span className={s.usage} data-testid="account-usage">{t("usage", { patterns: usage.patterns, maxPatterns: usage.maxPatterns, photos: Math.ceil(usage.photos / 1048576), maxPhotos: Math.round(usage.maxPhotos / 1048576) })}</span> }] : []),
          "-",
          // the account's pages (SPEC §15.39)
          ...(["patterns", "threads", "beads", "fabrics", "account"] as const).map((page) => ({ label: t(PAGE_LABEL[page]), onClick: () => go(page) })),
          "-",
          { label: t("signOut"), onClick: async () => { await beforeSignOut?.(); await authClient.signOut(); onSignedOut?.(); } },
        ]}
      />
    </span>
  );
}
