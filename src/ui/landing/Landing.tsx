import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { EDITOR, Link } from "@/i18n/navigation";
import { DEFAULT_LOOK } from "@/core/looks";
import { START_PROJECT } from "@/core/nav/pages";
import { SOURCE_URL } from "../common/source";
import { buttonClass, cx, Logo } from "../kit";
import { FloatedCaptions, FlossStates, MonthGrid, ProjectLine } from "./beside";
import { EditorPicture } from "./EditorPicture";
import { FIRST_SCREEN_SCRIPT } from "./firstScreen";
import { Languages } from "./Languages";
import { LandingLive } from "./LandingLive";
import { LANDING_LOOK_SCRIPT } from "./look";
import s from "./landing.module.css";

/** The seven parts, in order; `right`: its text stands at the right; `narrow`: beside the editor's window. */
const PARTS = [
  { id: "photo" }, { id: "autofill" }, { id: "editor", narrow: true, laptop: true }, { id: "files", right: true, laptop: true }, { id: "stock" }, { id: "stitching", right: true }, { id: "month" },
] as const satisfies readonly { id: string; right?: boolean; narrow?: boolean; laptop?: boolean }[];

/**
 * The landing page (SPEC §15.53): what пташечка does for designers and for stitchers, told by the crosses of one stork
 * that build every picture as the page scrolls, and a red thread that runs beside the texts. All its words are here,
 * drawn by the server; the pictures and the thread are drawn by scene/ (LandingLive). Always light, in the
 * colour this browser chose (look.ts). No account; a signed-in visitor never sees it (src/proxy.ts).
 */
export function Landing({ locale }: { locale: string }) {
  const t = useTranslations("landing");
  const app = useTranslations("app");
  const home = useTranslations("home");
  /** On a phone and a tablet other words: of what they have (app/[locale]/layout's `data-form`). */
  const by = (laptop: ReactNode, touch: ReactNode) => (
    <>
      <div className={s.laptop}>{laptop}</div>
      <div className={s.touch}>{touch}</div>
    </>
  );
  const start = (main: boolean, testId?: string) => (
    <div>
      <Link href={START_PROJECT} prefetch={false} className={buttonClass({ variant: main ? "primary" : "soft", size: "lg" })} data-testid={testId}>{t("start")}</Link>
      <p className={s.quiet}>{t("startNote")}</p>
      {main && <p className={s.quiet}>{t("onLaptop")}</p>}
    </div>
  );
  /** The two ways in: the editor, and a project. */
  const ways = (testId?: string) => by(
    <div className={s.ways}>
      <div>
        <Link href={EDITOR} className={buttonClass({ variant: "primary", size: "lg" })} data-testid={testId && `${testId}-open`}>{t("open")}</Link>
        <p className={s.quiet}>{t("openNote")}</p>
      </div>
      {start(false, testId && `${testId}-start`)}
    </div>,
    <div className={s.ways}>{start(true)}</div>,
  );
  const place = <i className={s.thread} data-l="host" aria-hidden="true" />;
  return (
    <div key={locale} className={s.page} data-theme={DEFAULT_LOOK} data-testid="landing" suppressHydrationWarning>
      <div className={s.landing} suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: LANDING_LOOK_SCRIPT }} />
        {/* the first screen has its size before the first paint */}
        <script dangerouslySetInnerHTML={{ __html: FIRST_SCREEN_SCRIPT }} />
        {/* the installed app opens at /start; installed from this page, the tab becomes its window without a reload */}
        <script dangerouslySetInnerHTML={{ __html: `(function(m){function go(){if(m.matches&&document.querySelector('[data-testid="landing"]'))location.replace("/${locale}/start")}go();m.addEventListener("change",go)})(matchMedia("(display-mode: standalone)"))` }} />
        <header className={cx(s.head, s.finger)} data-l="head">
          <span className={s.brand} data-l="brand"><Logo size={36} />пташечка</span>
          <Languages locale={locale} label={app("language")} />
          <Link href="/help" className={cx(buttonClass(), s.long)}>{t("help")}</Link>
          <Link href="/start?sign-in=1" className={buttonClass()} prefetch={false} data-testid="landing-sign-in">{t("signIn")}</Link>
        </header>

        <div className={s.track}>
          <div className={s.stage}>
            <EditorPicture className={cx(s.around)} label={t("picture.editor")} />
            <MonthGrid className={cx(s.around)} locale={locale} />
            <canvas className={s.held} data-l="held" role="img" aria-label={t("picture.crosses")} />
            <div className={s.stills} data-l="stills" aria-hidden="true" />
            <FloatedCaptions className={cx(s.around, s.over)} />
            <FlossStates className={cx(s.around, s.over)} />
            <ProjectLine className={cx(s.around, s.over)} locale={locale} />
          </div>
        </div>
        <div className={cx(s.thread, s.running)} data-l="thread" aria-hidden="true" />

        <main>
          <section>
            <canvas className={s.first} data-l="first" aria-hidden="true" />
            <div className={s.knob} data-l="knob" role="slider" tabIndex={0} aria-label={t("knob")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={56} data-testid="landing-knob">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5" /></svg>
            </div>
            <div className={s.hero}>
              <div data-l="words">
                <h1>{t.rich("title", { br: () => <br /> })}</h1>
                <p className={s.lead}>{t("lead")}</p>
                {ways("landing")}
              </div>
            </div>
          </section>

          {PARTS.map((p, i) => {
            const text = (key: string) => <p>{t.rich(`${p.id}.${key}`, { check: (c) => <Link href="/check" data-testid="landing-check">{c}</Link> })}</p>;
            return (
              <section key={p.id} className={cx(s.text, "right" in p && s.right, "narrow" in p && s.narrow)} style={{ "--i": i + 1 } as React.CSSProperties} data-l="text">
                <div className={s.block} data-l="block">
                  <h2>{t(`${p.id}.title`)}</h2>
                  <i className={s.line} data-l="line" />
                  {"laptop" in p ? by(text("text"), text("touch")) : text("text")}
                  {place}
                </div>
              </section>
            );
          })}

          <section className={s.last}>
            <div data-l="end">
              <h2>{t("again")}</h2>
              {ways()}
            </div>
            {place}
          </section>
        </main>

        <footer className={cx(s.foot, s.finger)} data-l="foot">
          <span>{home("freeSoftware")}</span>
          <a href={SOURCE_URL} target="_blank" rel="noopener">{home("source")}</a>
          <Link href="/help">{t("help")}</Link>
          <Link href="/support">{t("support")}</Link>
          <Link href="/privacy">{home("privacy")}</Link>
        </footer>
        <LandingLive locale={locale} />
      </div>
    </div>
  );
}
