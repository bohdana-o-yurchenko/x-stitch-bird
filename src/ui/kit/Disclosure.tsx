"use client";

import { useId, useState, type ReactNode } from "react";
import { cx } from "./cx";
import { Icon, type IconName } from "./Icon";
import { useUnfold } from "./ground";
import { motion } from "./motion";
import s from "./disclosure.module.css";

/**
 * A line that opens what is under it, and closes it. plain: "More" in a form or a panel · bold: a section of the side panel ·
 * big: a group on a page. `note`: a quiet word before the ⌄ (how many). By itself, `defaultOpen`; or its state is kept
 * elsewhere, `open` + `onToggle`. `testId` is the whole; its line has `<testId>-toggle`.
 */
export function Disclosure({ label, children, look = "plain", icon, note, size = "md", open: given, defaultOpen = false, onToggle, className, testId, data }: {
  label: ReactNode;
  children: ReactNode;
  look?: "plain" | "bold" | "big";
  icon?: IconName;
  note?: ReactNode;
  /** lg 48: touch. */
  size?: "md" | "lg";
  open?: boolean;
  defaultOpen?: boolean;
  onToggle?: (open: boolean) => void;
  className?: string;
  testId?: string;
  data?: Record<`data-${string}`, string | undefined>;
}) {
  const id = useId();
  const [own, setOwn] = useState(defaultOpen);
  const open = given ?? own;
  const fold = useUnfold(open);
  return (
    <div className={className} data-testid={testId} {...data}>
      <button type="button" className={cx(s.line, look !== "plain" && s[look], size === "lg" && s.lg)} aria-expanded={open} aria-controls={id} data-testid={testId && `${testId}-toggle`}
        onClick={() => {
          setOwn(!open);
          onToggle?.(!open);
        }}>
        {icon && <span className={s.sign}><Icon name={icon} /></span>}
        <span className={s.label}>{label}</span>
        {note && <span className={s.note}>{note}</span>}
        <Icon name="down" className={s.arrow} />
      </button>
      <div ref={fold} id={id} className={cx(motion.unfold, open && motion.unfolded)} inert={!open}>
        <div><div className={s.in}>{children}</div></div>
      </div>
    </div>
  );
}
