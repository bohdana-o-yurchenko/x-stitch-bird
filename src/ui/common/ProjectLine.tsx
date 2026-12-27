"use client";

import { useTranslations } from "next-intl";
import type { Status } from "@/core/projects/projects";
import { cx, Icon } from "../kit";
import { StatusSign } from "./StatusSign";
import s from "./projectLine.module.css";

/** One fact of the line; with a `title`, why it says so. Nothing: left out. */
export type LineFact = string | { text: string; title?: string } | null | undefined | false;

/**
 * The line under a project's name. What is missing (`need`) comes first, dark and bold, with its sign; the rest is quiet,
 * a `status` in it with its own sign. `cut`: one line whatever its length, the quiet part ends in "…".
 */
export function ProjectLine({ need, status, rest = [], cut, className, testId }: {
  need?: string | null;
  status?: Status;
  rest?: readonly LineFact[];
  cut?: boolean;
  className?: string;
  testId?: string;
}) {
  const t = useTranslations("projectsPage");
  const facts = [status && t(`status_${status}`), ...rest].flatMap((x) => (!x ? [] : typeof x === "string" ? [{ text: x, title: undefined }] : [x]));
  const words = facts.map((f, i) => <span key={i} title={f.title}>{i > 0 && ", "}{f.text}</span>);
  return (
    <span className={cx(s.line, cut && s.cut, className)} data-testid={testId}>
      {need && <span className={s.need}><Icon name="alert" size="sm" />{need}</span>}
      {facts.length > 0 && <span className={s.rest}>{status && <StatusSign status={status} size="sm" />}<span>{words}</span></span>}
    </span>
  );
}
