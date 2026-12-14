"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { hrefOf } from "@/core/nav/pages";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { Bird } from "../common/EmptyState";
import { buttonClass, Placeholder } from "../kit";

/**
 * A page that is only on a laptop (the editor, Patterns, Special stitches, reader checks, usage, access) opened on a
 * phone or tablet: said plainly, with the way to Projects. Nothing of that page is loaded here (mobile plan 2.2).
 */
export function OnLaptop() {
  const t = useTranslations("mobile");
  return (
    <div className={home.page}>
      <main className={home.main}>
        <Placeholder art={<Bird />} title={t("onLaptopTitle")} hint={t("onLaptopBody")} testId="on-laptop">
          <Link href={hrefOf("projects")} className={buttonClass({ variant: "primary" })}>{t("toProjects")}</Link>
        </Placeholder>
      </main>
      <HomeFooter />
    </div>
  );
}
