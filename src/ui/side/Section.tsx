import type { ReactNode } from "react";
import s from "./side.module.css";

/** What a side-panel section holds; its name, "?" and ✕ are the panel's (SPEC §15.32). */
export function Section({ id, testId, children }: { id: string; testId?: string; children: ReactNode }) {
  return (
    <div className={s.section} data-section={id} data-testid={testId}>
      {children}
    </div>
  );
}

/** Lines that belong together, under their name. */
export function Group({ title, children, testId }: { title?: ReactNode; children: ReactNode; testId?: string }) {
  return (
    <div className={s.group} data-testid={testId}>
      {title && <h4 className={s.groupTitle}>{title}</h4>}
      {children}
    </div>
  );
}
