"use client";

import { useLocale } from "next-intl";
import type { Project } from "@/core/projects/projects";
import { Link } from "@/i18n/navigation";
import { ui } from "../common/widgets";
import { projectHref } from "./projectHref";
import { Meter } from "../kit";
import { percent } from "../common/progressFormat";

/** A project in progress now: its name, a bar and the percent. */
export function InProgressView({ p, share }: { p: Project; share: number | null }) {
  const locale = useLocale();
  return (
    <li>
      <Link href={projectHref(p)}>{p.name}</Link>
      <Meter label={p.name} value={Math.round((share ?? 0) * 100)} />
      <span className={ui.hint}>{share !== null ? percent(share, locale) : "—"}</span>
    </li>
  );
}
