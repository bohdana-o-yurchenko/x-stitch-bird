import type { ReactNode } from "react";
import { Bird, type BirdKind } from "./Bird";
import { cx } from "./cx";
import { Icon, type IconName } from "./Icon";
import { Logo } from "./Logo";
import s from "./placeholder.module.css";

const BIRD = { empty: "twig", error: "torn", notFound: "look" } as const;
const SIGN = { empty: "search", error: "offline", notFound: "search" } as const;

/**
 * Nothing to show in a place: nothing here yet, nothing found, it can't be read, a page that isn't. What that means and what
 * can be done (`children`: buttons). md, a page's main place: a stork, by the kind or `art` ("logo" only where the app
 * introduces itself) · sm, in a panel, a dialog, a list: a sign (`icon`; null: none).
 */
export function Placeholder({ kind = "empty", title, hint, art, icon, children, size = "md", heading: H = "h2", testId, className }: {
  kind?: "empty" | "error" | "notFound";
  title: ReactNode;
  hint?: ReactNode;
  art?: BirdKind | "logo";
  icon?: IconName | null;
  children?: ReactNode;
  size?: "sm" | "md";
  /** The title's level: h1 when it is the page's main words. */
  heading?: "h1" | "h2";
  testId?: string;
  className?: string;
}) {
  const sign = icon === undefined ? SIGN[kind] : icon;
  return (
    <section className={cx(s.placeholder, size === "sm" && s.sm, className)} role={kind === "error" ? "alert" : undefined} data-kind={kind} data-testid={testId}>
      {size === "md" && <span className={s.art}>{art === "logo" ? <Logo size={112} /> : <Bird kind={art ?? BIRD[kind]} />}</span>}
      {size === "sm" && sign && <span className={s.sign}><Icon name={sign} size="lg" /></span>}
      <H>{title}</H>
      {hint && <p>{hint}</p>}
      {children && <div className={s.actions}>{children}</div>}
    </section>
  );
}
