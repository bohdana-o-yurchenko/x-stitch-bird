"use client";

import { cx } from "./cx";
import { useDevice } from "./device";
import { Icon, type IconName } from "./Icon";
import s from "./bottomNav.module.css";

export interface NavPlace {
  id: string;
  label: string;
  icon: IconName;
  /** Its address, with the language. */
  href: string;
  testId?: string;
}

/**
 * The places of the app at the bottom of a phone and a tablet: links, the current one in the accent. On a phone the name is
 * under its sign, on a tablet beside it. A plain press asks the page to go there (`onGo`; the current one too: to its top); a
 * press for a new tab stays the browser's. Under it is the room for the phone's own gesture bar.
 */
export function BottomNav({ places, current, onGo, label, hidden, wide, className, testId }: {
  places: readonly NavPlace[];
  /** Its `id`; null: a page that is in none of them. */
  current: string | null;
  onGo: (place: NavPlace) => void;
  /** What they are, for screen readers. */
  label: string;
  /** Out of the way while the page is read (`useScrollAway`): the bar is then over the page, not under it. */
  hidden?: boolean;
  /** Names beside the signs; a tablet has it by itself. */
  wide?: boolean;
  /** Layout only. */
  className?: string;
  testId?: string;
}) {
  const tablet = useDevice() === "tablet";
  return (
    <nav className={cx(s.nav, (wide ?? tablet) && s.wide, hidden && s.hidden, className)} aria-label={label} data-testid={testId}>
      {places.map((p) => (
        <a key={p.id} href={p.href} aria-current={p.id === current ? "page" : undefined} data-testid={p.testId} onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          onGo(p);
        }}>
          <Icon name={p.icon} size="lg" />
          <span>{p.label}</span>
        </a>
      ))}
    </nav>
  );
}
