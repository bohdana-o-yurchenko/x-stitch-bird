"use client";

import { HomeHeader } from "../home/HomeHeader";
import { RowsSkeleton, Skeleton, TopBar } from "../kit";
import { PhoneGate } from "../mobile/MobileSoon";
import { frame } from "../common/pageFrame";
import shell from "./appShell.module.css";

const nothing = () => {};

/**
 * What the server draws of every app page (B69 M5), painted before any script runs: the bar as it is while the
 * session isn't known (the boot marks pick its tabs) and a neutral page under it. Nothing here depends on the address,
 * the session or any data — it is one document for all of them, the one the installed app saves.
 *
 * Both frames are drawn — the laptop's bar and the phone's (mobile plan 2.2) — and CSS shows the one that fits
 * (`<html data-form>`, set before the first paint): the app that takes over has the same bar in the same place.
 */
export function AppShell() {
  return (
    <PhoneGate>
    <div data-testid="app-shell" className={shell.both}>
      <div className={`${frame.shell} ${shell.laptop}`}>
        <HomeHeader section={null} user={null} pending signInOpen={false} setSignInOpen={nothing} />
        <div className={frame.scroller}>
          <main className={frame.main} aria-busy="true">
            <Skeleton shape="line" width={180} height={22} />
            <RowsSkeleton rows={5} thumb={52} height={68} />
          </main>
        </div>
      </div>
      <div className={`${shell.phone}`} aria-busy="true">
        <TopBar title={<Skeleton shape="line" width={120} height={20} />} menuLabel="☰" onMenu={nothing}
          action={<span className={shell.slot} />} trailing={<span className={shell.badge} aria-hidden />} />
        <div className={shell.body}>
          <RowsSkeleton rows={6} thumb={52} height={72} />
        </div>
      </div>
    </div>
    </PhoneGate>
  );
}
