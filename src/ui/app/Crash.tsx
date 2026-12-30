"use client";

import { useEffect, useState } from "react";
import { catchError } from "next/error";
import { useLocale, useTranslations } from "next-intl";
import { frame } from "../common/pageFrame";
import { PagesShell } from "../home/PagesShell";
import { useFormFactor } from "../hooks/useFormFactor";
import { Button, Placeholder } from "../kit";
import { supportMail } from "../support/support";

/**
 * A page that broke while it was drawn: what happened, and Try again. That loads the page anew, not Next's `retry`: the
 * app's pages are drawn from this device's data, and code that couldn't be fetched (a new version) comes only so.
 * Without the internet it is the page's code that is missing: nothing broke, and it says so.
 */
export function Crash({ error }: { error: unknown }) {
  const t = useTranslations("crash");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [offline] = useState(() => navigator.onLine === false);
  useEffect(() => console.error(error), [error]);
  return (
    <div className={frame.page}>
      <main className={frame.main}>
        <Placeholder kind="error" art={offline ? "offline" : "failed"} heading="h1" title={t(offline ? "offline" : "title")} hint={offline ? t("offlineHint") : t.rich("body", { a: (c) => <a href={supportMail(locale)}>{c}</a> })} testId="crash">
          <Button icon="retry" onClick={() => window.location.reload()} testId="crash-again">{tc("tryAgain")}</Button>
        </Placeholder>
      </main>
    </div>
  );
}

/** Round a page under its bar: broken, it leaves the bar, the toasts and the other pages as they are. */
export const PageCrash = catchError((_: object, { error }) => <Crash error={error} />);

/** The same with nothing of the page left: on the page's ground, without a bar. */
export function BareCrash({ error }: { error: unknown }) {
  return <div className={frame.shell}><div className={frame.scroller}><Crash error={error} /></div></div>;
}

/** An app page's together with its bar (it draws its bar itself, ui/app/AppRoot): under the laptop's bar; a phone has it bare. */
export function AppCrash({ error }: { error: unknown }) {
  return useFormFactor() === "laptop" ? <PagesShell><Crash error={error} /></PagesShell> : <BareCrash error={error} />;
}
