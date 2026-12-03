"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useSession } from "../account/useSession";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { useHomePath } from "../nav/useVisitor";
import { cx, ui } from "./widgets";

/** 404, under the pages' bar: what happened, and the way home. */
export function NotFound() {
  const t = useTranslations("notFound");
  const { data } = useSession();
  const mainPage = useHomePath();
  return (
    <div className={home.page}>
      <main className={cx(home.main, home.roleOnly)} data-testid="not-found">
        <h1>{t("title")}</h1>
        <p>{t("body")}</p>
        <span className={home.roleButtons}>
          <Link href={data?.user ? mainPage : "/"} className={cx(ui.btn, ui.primary)}>{t("home")}</Link>
        </span>
      </main>
      <HomeFooter />
    </div>
  );
}
