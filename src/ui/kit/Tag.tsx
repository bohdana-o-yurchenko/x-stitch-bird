import type { ReactNode } from "react";
import { cx } from "./cx";
import { Icon, type IconName } from "./Icon";
import s from "./tag.module.css";

export type TagTone = "default" | "accent" | "success" | "danger";

/** A short word or number about a thing (a status, what it lacks, what is coming): coloured words without a shape, for it is never pressed. A status has its sign. */
export function Tag({ tone = "default", icon, children, title, className, testId, ...aria }: { tone?: TagTone; icon?: IconName; children: ReactNode; title?: string; /** Layout only. */ className?: string; testId?: string; "aria-label"?: string }) {
  return (
    <span className={cx(s.tag, tone !== "default" && s[tone], className)} title={title} data-testid={testId} {...aria}>
      {icon && <Icon name={icon} size="sm" />}
      {children}
    </span>
  );
}
