"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useSession } from "../account/useSession";
import { HomeFooter } from "../home/HomeHeader";
import home from "../home/home.module.css";
import { useHomePath } from "../nav/useVisitor";
import { Bird } from "./EmptyState";
import { buttonClass, Placeholder } from "../kit";

/** 404, under the pages' bar: what happened, and the way home. */
export function NotFound() {
  const t = useTranslations("notFound");
  const { data } = useSession();
  const mainPage = useHomePath();
  return (
    <div className={home.page}>
      <main className={home.main}>
        <Placeholder kind="notFound" art={<Bird />} title={t("title")} hint={t("body")} testId="not-found">
          <Link href={data?.user ? mainPage : "/"} className={buttonClass({ variant: "primary" })}>{t("home")}</Link>
        </Placeholder>
      </main>
      <HomeFooter />
    </div>
  );
}
