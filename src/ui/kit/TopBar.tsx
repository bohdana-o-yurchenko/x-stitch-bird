import type { ReactNode } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import { Menu, type MenuItem } from "./Menu";
import s from "./topbar.module.css";

/**
 * The head of a page on a phone and a tablet, 56 high, under the status bar: the page's name, the sync sign, the page's one
 * main action. A page above another has ‹ and a smaller name, cut when long: the whole one is on the page. `views`: the page
 * has several, and its name says which one this is and opens them (the stash on a phone).
 */
export function TopBar({ title, back, views, children, trailing, action, hidden, className, testId }: {
  title: string;
  back?: { label: string; onBack: () => void; testId?: string };
  /** `label`: what the list is ("What to show"), the title of its sheet. The current one is `checked`. */
  views?: { label: string; items: MenuItem[]; testId?: string; menuTestId?: string };
  /** Between the name and the sync sign. */
  children?: ReactNode;
  /** The sync sign. */
  trailing?: ReactNode;
  /** ＋ (`IconButton variant="filled" size="lg"`), another one action, or the ⋯ of what is open. */
  action?: ReactNode;
  /** Out of the way while the page is read (`useScrollAway`): the bar is then over the page, not above it. */
  hidden?: boolean;
  /** Layout only. */
  className?: string;
  testId?: string;
}) {
  return (
    <header className={cx(s.bar, back && s.pushed, hidden && s.hidden, className)} data-testid={testId}>
      {back && <IconButton icon="back" label={back.label} size="lg" onClick={back.onBack} testId={back.testId} />}
      <h1 className={cx(s.title, views && s.switch)}>
        {views ? <Menu className={s.views} name={`${title}: ${views.label}`} of={views.label} items={views.items} testId={views.testId} menuTestId={views.menuTestId} label={<><span>{title}</span><Icon name="down" /></>} /> : title}
      </h1>
      {children}
      {trailing && <span className={s.trailing}>{trailing}</span>}
      {action}
    </header>
  );
}
