"use client";

import { useTranslations } from "next-intl";
import { Facts } from "../common/Facts";
import { PanelPart, SidePanel } from "../common/SidePanel";
import { Icon } from "../kit";
import s from "./accountPanel.module.css";

/**
 * The Account page's side panel (canvas "AccountPanel"): who is signed in — the mail, the name when the account has one,
 * since when. In a narrow window it stands on top of the page.
 */
export function AccountPanel({ email, name, since }: { email: string; name?: string; since?: string | null }) {
  const t = useTranslations("accountPage");
  return (
    <SidePanel label={t("signedInAs")} className={s.panel} testId="account-panel">
      <PanelPart ground>
        <div className={s.person}>
          <h2><Icon name="me" /><span>{t("signedInAs")}</span></h2>
          <Facts rows={[
            { icon: "mail", label: t("email"), value: <span data-testid="account-email">{email}</span> },
            !!name && { icon: "me", label: t("name"), value: name },
            !!since && { icon: "cal", label: t("since"), value: <b>{since.replace(" р.", "\u00a0р.")}</b> },
          ]} />
        </div>
      </PanelPart>
    </SidePanel>
  );
}
