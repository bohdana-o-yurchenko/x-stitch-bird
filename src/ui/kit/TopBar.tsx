import type { ReactNode } from "react";
import { cx } from "./cx";
import { IconButton } from "./IconButton";
import s from "./topbar.module.css";

/**
 * The phone's bar (mobile plan 2.4, §3.0): the burger, the page's title, its one main action, and a place for the sync
 * badge. Under the status bar (the safe area), stuck to the top; the burger and the action are touch targets.
 */
export function TopBar({ title, menuLabel, onMenu, action, trailing, className, testId }: {
  title: ReactNode;
  /** The burger's name for screen readers. */
  menuLabel: string;
  onMenu: () => void;
  /** The page's one main action (＋). */
  action?: ReactNode;
  /** Beside it: the sync badge. */
  trailing?: ReactNode;
  className?: string;
  testId?: string;
}) {
  return (
    <header className={cx(s.bar, className)} data-testid={testId}>
      <IconButton icon="menu" label={menuLabel} size="lg" onClick={onMenu} testId="topbar-menu" />
      <h1 className={s.title}>{title}</h1>
      {action}
      {trailing && <span className={s.trailing}>{trailing}</span>}
    </header>
  );
}
