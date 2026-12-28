import { HelpToc } from "../help/HelpToc";
import { Icon, type IconName } from "../kit";
import { POLICY } from "./policy";
import s from "./privacy.module.css";

/** Each section's sign, in the policy's order (board S7-privacy-web). */
const SIGNS: IconName[] = ["device", "me", "eye", "lock", "mail", "cloud", "stats", "clock", "shield", "heart", "edit"];

/** The privacy policy page (static; a link to it sits at the bottom of the main menu). */
export function PrivacyPolicy({ locale }: { locale: string }) {
  const p = POLICY[locale === "uk" ? "uk" : "en"];
  const contents = p.sections.map((sec, i) => ({ id: `part-${i + 1}`, q: sec.title }));
  return (
    <div className={s.page}>
      <div className={s.cols}>
        <HelpToc side="left" title={p.title} groups={[{ title: p.title, qs: contents }]} />
        <div className={s.scroll} data-help-scroll>
          <main className={s.doc} data-testid="privacy">
            <h1 className={s.title}>{p.title}</h1>
            <p className={s.updated}>{p.updated}</p>
            <p className={s.intro}>{p.intro}</p>
            {p.sections.map((sec, i) => (
              <section key={sec.title} id={`part-${i + 1}`} className={s.section}>
                <h2><Icon name={SIGNS[i] ?? "info"} />{sec.title}</h2>
                {sec.body.map((t, j) => <p key={j}>{t}</p>)}
              </section>
            ))}
          </main>
        </div>
      </div>
    </div>
  );
}
