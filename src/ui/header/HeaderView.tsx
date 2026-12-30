"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AccountButton } from "../account/AccountButton";
import { AppBrand } from "../common/AppBrand";
import { SyncStatus } from "../common/SyncStatus";
import layout from "../layout/layout.module.css";
import { buttonClass, Icon, Menu } from "../kit";
import { AppMenu } from "./AppMenu";
import s from "./header.module.css";
import { PatternMenu } from "./PatternMenu";
import { PatternName } from "./PatternName";
import { ShortcutsPanel } from "./ShortcutsInfo";
import { ToolBar } from "./ToolBar";
import type { HeaderVM } from "./useHeader";

export function HeaderView({ bar, place, signedIn, transform, saveNow, panelToggle }: HeaderVM & { panelToggle: ReactNode }) {
  const t = useTranslations();
  const label = t("header.transform");
  const tools = (
    <div className={s.toolGroup} data-toolgroup>
      <ToolBar />
      <span className={s.sep} data-tight={9} />
      <Menu className={buttonClass({ variant: "bare" })} name={label} label={<>{label.replace(" ▾", "")}<Icon name="down" size="sm" /></>} items={transform} />
    </div>
  );
  return (
    <>
      <header ref={bar} className={layout.topBar} data-place={place} data-hints="quick">
        {/* signed in, the logo leads to the main page, My patterns; signed out, to the landing page (SPEC §15.53). The
            open pattern is saved first */}
        <AppBrand sign link={signedIn} title={t("app.toMain")} testId="to-home" onClick={saveNow} />
        <PatternMenu />
        {/* takes the free space on its side, as the spacer does on the other */}
        <PatternName />
        {place === "one" && (
          <>
            <div data-slot="tools">{tools}</div>
            <div className={s.spacer} data-slot="spacer" />
          </>
        )}
        <ShortcutsPanel />
        {/* these three stand exactly where the pages' bar has them (PagesBar) */}
        <SyncStatus />
        <AppMenu />
        <AccountButton />
        {panelToggle}
      </header>
      {place !== "one" && <div className={s.toolRow} data-tools={place} data-hints="quick">{tools}</div>}
    </>
  );
}
