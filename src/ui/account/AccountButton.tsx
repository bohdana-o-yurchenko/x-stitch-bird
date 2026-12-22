"use client";

import { useEffect } from "react";
import { Modal } from "../common/widgets";
import { readUsage, useAccountUsage } from "../common/usage";
import { hrefOf, menu, type PageId } from "@/core/nav/pages";
import { useTranslations } from "next-intl";
import { cx } from "../common/widgets";
import { SignInDialog } from "./SignInDialog";
import { useEditor, useEditorState } from "../hooks/editor";
import { useRouter } from "@/i18n/navigation";
import { signedInGuess, useVisitor } from "../nav/useVisitor";
import { useMode } from "./mode";
import { useSession } from "./useSession";
import { useSignOut } from "./useSignOut";
import s from "./account.module.css";
import { Button, buttonClass, Menu, Skeleton } from "../kit";
import { mbCeil, mbRound } from "@/core/text/bytes";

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
  const reveal = useEditorState((st) => (st.menuReveal?.menu === "pages" ? st.menuReveal.path : null));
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
      reveal={reveal}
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
      <Skeleton shape="circle" className={s.skeletonAvatar} />
      <span className={cx(buttonClass({ variant: "ghost" }), s.skeletonSignIn)}>{t("signIn")}</span>
    </span>
  );
}

/** "Sign in", or signed in: the initial, with the email and Sign out. Shared by the editor and the patterns page. */
export function AccountMenu({ user, signInOpen, setSignInOpen, onSignedIn, beforeSignOut, onSignedOut, beforeLeave, reveal, returnTo }: {
  user: { email: string; name?: string } | null;
  signInOpen: boolean;
  setSignInOpen: (on: boolean) => void;
  onSignedIn?: (email: string) => void;
  /** Runs first (the account's patterns leave this browser). */
  beforeSignOut?: () => Promise<unknown>;
  onSignedOut?: () => void;
  /** Runs before leaving for another page (the editor saves first). */
  beforeLeave?: () => void;
  /** Where signing in with Google leads back to; none: here. */
  returnTo?: string;
  /** Held open (the guide or a tip pointing at a page in it). */
  reveal?: string[] | null;
}) {
  const t = useTranslations("account");
  const router = useRouter();
  const label = useTranslations("home");
  const mode = useMode();
  const who = signedInGuess(useVisitor(), mode);
  const item = (id: PageId) => ({ id: `page-${id}`, label: label(id), onClick: () => {
    beforeLeave?.();
    router.push(hrefOf(id));
  } });
  // what the account holds against its limits (SPEC §15.35): read on sign-in, and again as the menu opens — the
  // same reading as the storage meter's
  const usage = useAccountUsage(!!user?.email);
  const ts = useTranslations("sync");
  const out = useSignOut({ before: beforeSignOut, after: onSignedOut });
  if (!user)
    return (
      <>
        <Button variant="ghost" testId="sign-in" onClick={() => setSignInOpen(true)}>{t("signIn")}</Button>
        {signInOpen && <SignInDialog onClose={() => setSignInOpen(false)} onSignedIn={onSignedIn} returnTo={returnTo} />}
      </>
    );
  const initial = (user.name || user.email).trim()[0]?.toUpperCase() ?? "?";
  return (
    <span data-testid="account">
      <Menu
        className={s.avatarBtn}
        reveal={reveal}
        label={<span className={s.avatar} title={user.email} aria-label={t("menu", { email: user.email })} onPointerDown={() => readUsage(true)}>{initial}</span>}
        items={[
          { label: user.email, hint: t("signedInHint"), onClick: () => {} },
          ...(usage ? [{ id: "usage", node: <span className={s.usage} data-testid="account-usage">{t("usage", { patterns: usage.patterns, maxPatterns: usage.maxPatterns, photos: mbCeil(usage.bytes), maxPhotos: mbRound(usage.maxBytes) })}</span> }] : []),
          "-",
          // every page this person has, from the pages' list (core/nav): the tabs', then the account's own
          ...menu("tabs", who).map(item),
          "-",
          ...menu("account", who).map(item),
          "-",
          // changes not in the account yet: asked first (B68 §13.1)
          { label: t("signOut"), onClick: out.ask },
        ]}
      />
      {out.waiting > 0 && (
        <Modal title={ts("signOutTitle", { n: out.waiting })} narrow onClose={out.cancel} buttons={[
          { label: ts("waitForSync"), onClick: out.waitForSync },
          { label: ts("signOutAnyway"), danger: true, onClick: out.signOut },
        ]}>
          <p>{ts("signOutBody")}</p>
        </Modal>
      )}
    </span>
  );
}
