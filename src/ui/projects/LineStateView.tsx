"use client";

import { useTranslations } from "next-intl";
import type { Line, Plan } from "@/core/projects/plan";
import type { BeadNeed, Project, ThreadNeed } from "@/core/projects/projects";
import { Link } from "@/i18n/navigation";
import { Icon } from "../common/Icon";
import { cx } from "../common/widgets";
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
  if (l.want <= 0) return null;
  if (l.would)
    return (
      <span className={s.state}>
        {l.short > 0 ? <span className={cx(s.word, s.wordWould)}>{t("wouldLack", { n: q(l.short) })}</span> : <span className={cx(s.word, s.wordWould)}><Icon name="check" size={12} />{t("wouldHaveIt")}</span>}
      </span>
    );
  const held = all.held.get(l.sub ?? l.need.ref);
  // who got it before this one: the projects earlier in the queue (or pinned) that took this colour
  const takers = l.short > 0 ? (held?.by ?? []).filter((x) => x.project !== project.id) : [];
  const nameOf = (id: string) => all.projects.find((x) => x.project.id === id);
  return (
    <span className={s.state}>
      {l.fromStash > 0 && <span className={s.word}><Icon name="check" size={12} />{t("inStash")}</span>}
      {l.coming > 0 && <span className={s.word}><Icon name="truck" size={13} />{t("comingN", { n: q(l.coming) })}</span>}
      {l.pinned > 0 && <span className={s.word} title={t("pinnedTitle")}><Icon name="pin" size={12} />{t("pinnedHere")}</span>}
      {l.short > 0 && <span className={cx(s.word, s.wordShort)}>{t("shortN", { n: q(l.short) })}</span>}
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
