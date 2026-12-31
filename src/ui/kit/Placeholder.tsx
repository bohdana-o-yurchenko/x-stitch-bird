import type { ReactNode } from "react";
import { Bird, type LargeBird, type SmallBird } from "./Bird";
import { cx } from "./cx";
import s from "./placeholder.module.css";

const BIRD = { empty: "empty", error: "failed", notFound: "gone" } as const;

/**
 * Nothing to show in a place: nothing here yet, nothing found, it can't be read, a page that isn't. What that means and what
 * can be done (`children`: buttons). Always with a stork, by the kind or by `art` ("noMatch" for a search, "offline" for what
 * can't be reached…): md, a page's main place, a large one · sm, in a panel, a dialog, a list, a small one.
 */
export function Placeholder({ kind = "empty", title, hint, art, children, size, heading: H = "h2", testId, className }: {
  kind?: "empty" | "error" | "notFound";
  title: ReactNode;
  hint?: ReactNode;
  children?: ReactNode;
  /** The title's level: h1 when it is the page's main words. */
  heading?: "h1" | "h2";
  testId?: string;
  className?: string;
} & ({ size?: "md"; art?: LargeBird } | { size: "sm"; art?: SmallBird })) {
  return (
    <section className={cx(s.placeholder, size === "sm" && s.sm, className)} role={kind === "error" ? "alert" : undefined} data-kind={kind} data-testid={testId}>
      {size === "sm" ? <Bird size="sm" kind={art ?? BIRD[kind]} className={s.art} /> : <Bird kind={art ?? BIRD[kind]} className={s.art} />}
      <H>{title}</H>
      {hint && <p>{hint}</p>}
      {children && <div className={s.actions}>{children}</div>}
    </section>
  );
}
