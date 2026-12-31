"use client";

import { useEffect, useSyncExternalStore, type CSSProperties } from "react";
import { frame } from "../common/pageFrame";
import { Button, Placeholder } from "../kit";
import { applyLook, savedLook } from "../theme/appTheme";

/** Written here, as the offline page's: the words didn't load either. The same as `crash` in messages/. */
const TEXT = {
  uk: { title: "Щось зламалося", body: "Спробуйте ще раз. Якщо не допоможе, напишіть нам.", again: "Спробувати ще раз" },
  en: { title: "Something broke", body: "Try again. If it doesn’t help, write to us.", again: "Try again" },
};
/** The interface's font comes with the layout: here its stand-in (globals.css). */
const NO_FONT = { "--font-fixel": "\"Fixel fallback\"" } as CSSProperties;
const never = () => () => {};

/** The whole document, when even the layout broke: its own <html>, the look put on by hand. */
export function GlobalCrash({ error }: { error: unknown }) {
  const lang = useSyncExternalStore(never, () => (/^\/en(\/|$)/.test(window.location.pathname) ? "en" : "uk"), () => "uk" as const);
  const t = TEXT[lang];
  useEffect(() => {
    console.error(error);
    try {
      applyLook(savedLook());
    } catch {
      // the look may be what broke: the default one then
    }
  }, [error]);
  return (
    <html lang={lang} style={NO_FONT} suppressHydrationWarning>
      <body>
        <title>{t.title}</title>
        <div className={frame.shell}>
          <main className={frame.main}>
            <Placeholder kind="error" heading="h1" title={t.title} hint={t.body} testId="crash">
              <Button icon="retry" onClick={() => window.location.reload()} testId="crash-again">{t.again}</Button>
            </Placeholder>
          </main>
        </div>
      </body>
    </html>
  );
}
