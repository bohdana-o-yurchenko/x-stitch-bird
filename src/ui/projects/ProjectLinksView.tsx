"use client";

import { Fragment } from "react";
import type { Project } from "@/core/projects/projects";
import { Link } from "@/i18n/navigation";
import { projectHref } from "./projectHref";
import s from "./projects.module.css";

/** The projects' names, each leading to its project. */
export function ProjectLinksView({ of }: { of: readonly Project[] }) {
  return of.map((p, n) => <Fragment key={p.id}>{n > 0 && ", "}<Link href={projectHref(p)} className={s.buyProject}>{p.name}</Link></Fragment>);
}
