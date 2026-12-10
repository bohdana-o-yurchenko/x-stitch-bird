"use client";

import { HomeHeader } from "../home/HomeHeader";
import { RowsSkeleton, Skeleton } from "../kit";
import s from "../home/home.module.css";

const nothing = () => {};

/**
 * What the server draws of every app page (B69 M5), painted before any script runs: the bar as it is while the
 * session isn't known (the boot marks pick its tabs) and a neutral page under it. Nothing here depends on the address,
 * the session or any data — it is one document for all of them, the one the installed app saves.
 */
export function AppShell() {
  return (
    <div className={s.shell} data-testid="app-shell">
      <HomeHeader section={null} user={null} pending signInOpen={false} setSignInOpen={nothing} />
      <div className={s.scroller}>
        <main className={s.main} aria-busy="true">
          <Skeleton shape="line" width={180} height={22} />
          <RowsSkeleton rows={5} thumb={52} height={68} />
        </main>
      </div>
    </div>
  );
}
