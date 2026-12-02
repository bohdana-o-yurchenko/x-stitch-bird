"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AppBrand, PageLoading } from "./common/AppBrand";
import bar from "./common/appBar.module.css";
import { ui, cx } from "./common/widgets";
import { guessStitchOnly, useStitchOnly } from "./account/mode";
import { useSession } from "./account/useSession";
import s from "./home/home.module.css";

// The editor needs canvas, pointer events and IndexedDB, so it only renders in the browser.
const EditorApp = dynamic(() => import("./EditorApp"), { ssr: false, loading: () => <PageLoading compact /> });

/**
 * The editor — not for an account that only stitches (SPEC §15.80): it's told so plainly, with the way to its projects.
 * While that isn't known yet, this browser's guess decides whether the editor starts or waits a moment.
 */
export function EditorEntry() {
  return <Gate />;
}

// decided in the browser only (the role and this browser's guess aren't known on the server): the same loading bar first
const Gate = dynamic(() => Promise.resolve(EditorGate), { ssr: false, loading: () => <PageLoading compact /> });

function EditorGate() {
  const { data, isPending } = useSession();
  const stitchOnly = useStitchOnly();
  const [guess] = useState(guessStitchOnly);
  const signedIn = !!data?.user;
  if (signedIn && stitchOnly) return <DesignersOnly />;
  if ((isPending || (signedIn && stitchOnly === null)) && guess) return <PageLoading compact />;
  return <EditorApp />;
}

function DesignersOnly() {
  const t = useTranslations("roles");
  return (
    <div className={s.shell}>
      <header className={bar.bar}>
        <AppBrand />
      </header>
      <main className={cx(s.main, s.roleOnly)} data-testid="designers-only">
        <h1>{t("editTitle")}</h1>
        <p>{t("editBody")}</p>
        <span className={s.roleButtons}>
          <Link href="/projects" className={cx(ui.btn, ui.primary)}>{t("toProjects")}</Link>
          <Link href="/support" className={ui.btn}>{t("writeToUs")}</Link>
        </span>
      </main>
    </div>
  );
}
