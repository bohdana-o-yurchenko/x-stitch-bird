import { Bird, buttonClass, Card, Icon } from "../kit";
import { SUPPORT, supportMail } from "./support";
import s from "./support.module.css";

/** "Something went wrong?" (static; ☰ ▸ Something went wrong?, next to the privacy policy). */
export function SupportPage({ locale }: { locale: string }) {
  const p = SUPPORT[locale === "uk" ? "uk" : "en"];
  return (
    <main className={s.page} data-testid="support">
      <h1 className={s.title}>{p.title}</h1>
      <div className={s.cols}>
        <div>
          <div className={s.words}>
            <div>
              <p>{p.intro}</p>
              <a className={buttonClass({ variant: "primary" })} href={supportMail(locale)} data-testid="support-mail"><Icon name="mail" />{p.write}</a>
            </div>
            <Bird kind="gift" cross={3.1} className={s.bird} />
          </div>
          <Card section icon="list" title={p.helps} className={s.helps}>
            <ul className={s.list}>{p.helpList.map((t) => <li key={t}><Icon name="check" />{t}</li>)}</ul>
          </Card>
        </div>
        <Card block icon="info" title={p.terms} className={s.terms}>
          {p.termsBody.map((t) => <p key={t}>{t}</p>)}
          <p><a className={s.link} href={`/${locale}/privacy`}>{p.privacy}</a></p>
        </Card>
      </div>
    </main>
  );
}
