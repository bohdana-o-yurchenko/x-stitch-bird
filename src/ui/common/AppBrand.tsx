"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cx, Logo } from "../kit";
import { useHomePath } from "../nav/useVisitor";
import s from "./brand.module.css";

/**
 * The stork and the name, one for every page's bar (SPEC §15.37): it leads to the mode's main page (My designs, or Projects
 * while stitching, §15.79), or signed out (`link` false) to the landing page (§15.53). `tail`: what joins
 * the name to the role beside it (PageBar). `under`: the name hides under this width; `sign`: only the stork, the name is said (the editor: its bar is full of tools). `onClick`: before leaving (the editor saves first).
 */
export function AppBrand({ under = 1040, sign, link = true, tail, onClick, title, testId }: { under?: 760 | 1040; sign?: boolean; link?: boolean; tail?: ReactNode; onClick?: () => void; title?: string; testId?: string }) {
  const t = useTranslations("app");
  const home = useHomePath();
  return (
    <Link href={link ? home : "/"} className={cx(s.brand, under === 760 ? s.under760 : s.under1040)} title={link ? title : t("toLanding")} aria-label={sign ? t("brand") : undefined} data-testid={testId} onClick={onClick}>
      <Logo size={32} />
      {!sign && <span className={s.name}><span>{t("brand")}</span>{tail}</span>}
    </Link>
  );
}
