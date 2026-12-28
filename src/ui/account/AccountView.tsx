"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { HelpLink } from "../common/HelpLink";
import { frame } from "../common/pageFrame";
import { buttonClass, Placeholder } from "../kit";
import s from "./accountPage.module.css";

/** The account page (SPEC §15.38): who is signed in at the side (`panel`), the account's page beside it. */
export function AccountView({ panel, children }: { panel: ReactNode; children: ReactNode }) {
  const t = useTranslations("accountPage");
  return (
    <div className={s.cols}>
      {panel}
      <main className={s.main} data-testid="account-page">
        <h1 className={s.title}>{t("account")}<HelpLink to="app#plans" /></h1>
        {children}
      </main>
    </div>
  );
}

/** The account is deleted: the whole page says so, and leads to the main one (nobody is signed in any more). */
export function AccountGone() {
  const t = useTranslations("accountPage");
  const tg = useTranslations("guard");
  return (
    <div className={frame.page}>
      <main className={frame.main}>
        <Placeholder heading="h1" art="look" title={t("deleted")} testId="account-deleted">
          <Link href="/" className={buttonClass({ variant: "primary" })}>{tg("home")}</Link>
        </Placeholder>
      </main>
    </div>
  );
}
