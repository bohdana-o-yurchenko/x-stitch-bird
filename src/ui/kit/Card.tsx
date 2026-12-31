import type { ReactNode } from "react";
import { cx } from "./cx";
import { Icon, type IconName } from "./Icon";
import s from "./card.module.css";

/**
 * A group on a page: its name with a short summary and the buttons of its head, then what is in it. No frame and no shadow:
 * the room round it sets it apart. `block`: a group of settings in a dialog or a side panel, on a soft ground of its own, with
 * its `icon`. `section`: a section of a page (an h2 of the section size), its sign in front; `tone="danger"`: that sign is red, where
 * the section deletes. `flush`: a list whose rows reach a little past the words over them.
 */
export function Card({ title, icon, meta, actions, block, section, tone, children, flush, testId, className, id }: {
  title?: ReactNode;
  icon?: IconName;
  meta?: ReactNode;
  actions?: ReactNode;
  block?: boolean;
  section?: boolean;
  tone?: "danger";
  children?: ReactNode;
  flush?: boolean;
  testId?: string;
  className?: string;
  id?: string;
}) {
  const Name = section ? "h2" : "h3";
  const body = children !== undefined && children !== null && children !== false;
  return (
    <section id={id} className={cx(s.card, block && s.block, section && s.section, tone && s.danger, className)} data-testid={testId}>
      {title !== undefined && (
        <header className={s.head}>
          {icon && <Icon name={icon} />}
          <Name>{title}</Name>
          {meta ? <span className={s.meta}>{meta}</span> : null}
          {actions ? <span className={s.actions}>{actions}</span> : null}
        </header>
      )}
      {body && <div className={cx(s.body, flush && s.flush)}>{children}</div>}
    </section>
  );
}
