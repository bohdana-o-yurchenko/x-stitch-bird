"use client";

import { useLocale } from "next-intl";
import type { Project } from "@/core/projects/projects";
import { Link } from "@/i18n/navigation";
import { ui } from "../common/widgets";
import { projectHref } from "./projectHref";
import { percent } from "./progressFormat";
import { projectStyles as shared } from "../common/projectStyles";

/** A project in progress now: its name, a bar and the percent. */
export function InProgressView({ p, share }: { p: Project; share: number | null }) {
  const locale = useLocale();
  return (
    <li>
      <Link href={projectHref(p)}>{p.name}</Link>
      <span className={shared.progressBar}><span style={{ width: `${Math.min(100, (share ?? 0) * 100)}%` }} /></span>
      <span className={ui.hint}>{share !== null ? percent(share, locale) : "—"}</span>
    </li>
  );
}
