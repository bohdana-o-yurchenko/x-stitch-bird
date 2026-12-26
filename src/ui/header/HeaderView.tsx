"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AccountButton } from "../account/AccountButton";
import { AppBrand } from "../common/AppBrand";
import appBar from "../common/appBar.module.css";
import { cx } from "../common/widgets";
import { buttonClass, Menu } from "../kit";
import { AppMenu } from "./AppMenu";
import s from "./header.module.css";
import { PatternMenu } from "./PatternMenu";
import { PatternName } from "./PatternName";
import { ShortcutsPanel } from "./ShortcutsInfo";
import { ToolBar } from "./ToolBar";
import type { HeaderVM } from "./useHeader";

export function HeaderView({ bar, stacked, signedIn, transform, saveNow, panelToggle }: HeaderVM & { panelToggle: ReactNode }) {
  const t = useTranslations();
  return (
    <header ref={bar} className={cx(appBar.bar, s.bar, stacked && s.stacked)}>
      {/* signed in, the logo leads to the main page, My patterns; signed out, to the landing page (SPEC §15.53). The
          open pattern is saved first */}
      <AppBrand under={760} link={signedIn} title={t("app.toMain")} testId="to-home" onClick={saveNow} />
      <PatternMenu />
      <PatternName />
      <div className={s.spacer} data-slot="spacer" />
      <div className={s.toolSlot} data-slot="tools">
        <div className={s.toolGroup}>
          <ToolBar />
          <span className={s.sep} />
          <Menu className={buttonClass({ variant: "bare" })} label={t("header.transform")} items={transform} />
        </div>
      </div>
      <div className={s.spacer} data-slot="spacer" />
      <ShortcutsPanel />
      <AppMenu />
      <AccountButton />
      {panelToggle}
    </header>
  );
}
