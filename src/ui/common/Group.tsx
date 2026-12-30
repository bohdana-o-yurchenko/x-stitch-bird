"use client";

import { useId, useState, type ReactNode } from "react";
import type { Status } from "@/core/projects/projects";
import { cx, Icon, motion, Roll, useUnfold, type IconName } from "../kit";
import { StatusSign } from "./StatusSign";
import s from "./group.module.css";

/**
 * A heading that folds its rows. Closed, it still says what matters (`shut`, else `info`); what belongs to the whole group
 * (`tools`) shows only while it is open. By itself, or its state is kept elsewhere: `open` + `onToggle`. `list`: a group of a
 * page's list (`ListPage`), its rows right under the name. `over`: something is
 * dragged onto it, its name is tinted.
 */
export function Group({ title, count, status, icon, info, shut, hint, tools, list, beside, over, headClassName, open: given, defaultOpen = true, onToggle, children, className, testId }: {
  title: string;
  count?: number | string;
  /** A project's status: its own sign. */
  status?: Status;
  icon?: IconName;
  /** A quiet word after the name: "6 colours, 2 missing". */
  info?: ReactNode;
  /** The word when it is closed, if another. */
  shut?: ReactNode;
  /** What the group means; not a part of the button. */
  hint?: ReactNode;
  tools?: ReactNode;
  list?: boolean;
  /** In a list of designs or projects: the name on the left, the rows beside it (a wide window). */
  beside?: boolean;
  over?: boolean;
  /** Of the line with the name; layout only. */
  headClassName?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onToggle?: (open: boolean) => void;
  children?: ReactNode;
  className?: string;
  testId?: string;
}) {
  const id = useId();
  const [own, setOwn] = useState(defaultOpen);
  const open = given ?? own;
  const fold = useUnfold(open);
  const word = open ? info : (shut ?? info);
  return (
    <section className={cx(beside && s.beside, list && s.list, className)} data-testid={testId}>
      <div data-move={`${id} line`} className={cx(s.head, over && s.over, headClassName)}>
        <h2 className={s.name}>
          <button type="button" className={s.button} aria-expanded={open} aria-controls={id} data-testid={testId && `${testId}-toggle`} onClick={() => {
            setOwn(!open);
            onToggle?.(!open);
          }}>
            {(status || icon) && <span className={s.sign}>{status ? <StatusSign status={status} /> : <Icon name={icon!} />}</span>}
            <span>{title}{count !== undefined && <span className={s.count}> <Roll text={count} /></span>}</span>
            {word && <span className={s.info}>{word}</span>}
            <Icon name="down" size="sm" className={s.arrow} />
          </button>
        </h2>
        {hint && <span className={s.hint}>{hint}</span>}
        {open && tools && <div className={s.tools}>{tools}</div>}
      </div>
      <div ref={fold} id={id} className={cx(motion.unfold, open && motion.unfolded)} inert={!open}><div>{children}</div></div>
    </section>
  );
}
