"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { MOBILE_SCREENS } from "@/core/nav/formFactor";
import { Bird } from "../common/EmptyState";
import { Placeholder } from "../kit";
import s from "./soon.module.css";

/**
 * Until the phone screens are released (`MOBILE_SCREENS`): on a phone, only this — the bird, "mobile is coming", and
 * the way to the privacy policy and support. Static: nothing of the app is loaded behind it.
 */
export function MobileSoon({ className }: { className?: string }) {
  const t = useTranslations("mobile");
  return (
    <main className={`${s.soon} ${className ?? ""}`}>
      <Placeholder art={<Bird />} title={t("soonTitle")} hint={t("soonBody")} testId="mobile-soon">
        <span className={s.links}>
          <Link href="/support">{t("soonSupport")}</Link>
          <Link href="/privacy">{t("soonPrivacy")}</Link>
        </span>
      </Placeholder>
    </main>
  );
}

/**
 * A server-drawn page (the landing, help, the app's frame) on a phone: CSS shows the placeholder instead of it before
 * the first paint (`<html data-form="phone">`), so there's no flash of the page underneath.
 */
export function PhoneGate({ children }: { children: React.ReactNode }) {
  if (MOBILE_SCREENS) return children;
  return (
    <>
      <div className={s.rest}>{children}</div>
      <MobileSoon className={s.gate} />
    </>
  );
}
