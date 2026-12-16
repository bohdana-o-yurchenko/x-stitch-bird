"use client";

import { useTranslations } from "next-intl";
import type { Line, Plan } from "@/core/projects/plan";
import { lineState, type StatePart } from "@/core/projects/readiness";
import type { BeadNeed, Project, ThreadNeed } from "@/core/projects/projects";
import { Link } from "@/i18n/navigation";
import { cx } from "../common/widgets";
import { StatusDot } from "../kit";
import s from "./projects.module.css";
import { projectHref } from "./projectHref";

const one = (n: number) => Math.round(n * 10) / 10;

/**
 * A colour's state in a project (SPEC §15.73), in the five words used everywhere: ✓ in the stash, 🚚 on its way,
 * 📌 ordered for it, missing (and who has it, when an earlier project took it), would lack (a wished-for one).
 */
export function LineStateView({ kind, line: l, project, all }: { kind: "floss" | "beads"; line: Line<ThreadNeed | BeadNeed>; project: Project; all: Plan }) {
  const t = useTranslations("projectsPage");
  const q = (v: number) => (kind === "floss" ? t("metresOnly", { n: one(v) }) : t("beadsN", { n: Math.ceil(v) }));
  const parts = lineState(l);
  if (!parts.length) return null;
  const word = (p: StatePart) => (
    <span key={p.is} className={cx(s.stateLine, l.would && s.stateWould)} title={p.is === "pinned" ? t("pinnedTitle") : undefined}>
      <StatusDot kind={p.dot} />
      {p.is === "stash" ? t("inStash") : p.is === "coming" ? t("comingN", { n: q(p.n) }) : p.is === "pinned" ? t("pinnedHere") : p.is === "short" ? t("shortN", { n: q(p.n) }) : p.is === "wouldLack" ? t("wouldLack", { n: q(p.n) }) : t("wouldHaveIt")}
    </span>
  );
  if (l.would) return <span className={s.state}>{parts.map(word)}</span>;
  const held = all.held.get(l.sub ?? l.need.ref);
  // who got it before this one: the projects earlier in the queue (or pinned) that took this colour
  const takers = l.short > 0 ? (held?.by ?? []).filter((x) => x.project !== project.id) : [];
  const nameOf = (id: string) => all.projects.find((x) => x.project.id === id);
  return (
    <span className={s.state}>
      {parts.map(word)}
      {/* who got it first: one line — the first of them, the rest as +N (all of them on hover) */}
      {takers.length > 0 && (() => {
        const named = takers.map((x) => nameOf(x.project)).filter((o): o is NonNullable<typeof o> => !!o);
        const all = named.map((o) => `«${o.project.name}»${o.place ? ` (№${o.place})` : ""}`).join(", ");
        const first = named[0];
        if (!first) return null;
        return (
          <span className={s.why} title={`${t("takenBy")} ${all}`} data-testid="taken-by">
            <span className={s.whyLead}>{t("takenBy")}</span>
            <Link href={projectHref(first.project)} className={s.whyName}>«{first.project.name}»</Link>
            {named.length > 1 && <span className={s.whyMore}>+{named.length - 1}</span>}
          </span>
        );
      })()}
    </span>
  );
}
