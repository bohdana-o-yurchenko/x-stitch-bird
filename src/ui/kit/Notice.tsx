import type { ReactNode } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import s from "./notice.module.css";

/**
 * What a person should know about the page or the panel it stands in: a "!" and the words. md: on a page, on a ground of its own,
 * with the button that helps (`action`) · sm: in a panel, a dialog, a form: only the "!" and the words. `alert`: said at once —
 * something was refused. What just happened is a Toast; what can't be shown at all is a Placeholder.
 */
export function Notice({ children, action, size = "md", alert, className, testId }: { children: ReactNode; action?: ReactNode; size?: "sm" | "md"; alert?: boolean; /** Layout only. */ className?: string; testId?: string }) {
  return (
    <div className={cx(s.notice, size === "sm" && s.sm, className)} role={alert ? "alert" : "status"} data-testid={testId}>
      <span className={s.sign}><Icon name="alert" /></span>
      <span className={s.words}>{children}</span>
      {action}
    </div>
  );
}
