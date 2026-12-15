"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { skeinMetres } from "@/core/calculator/skeins";
import type { Line, Plan } from "@/core/projects/plan";
import type { BeadNeed, Project, Source, ThreadNeed } from "@/core/projects/projects";
import { ColourCell } from "../common/ColourCell";
import { cx } from "../common/widgets";
import s from "./projects.module.css";
import { iconButtonClass, Menu, numClass, Table, type MenuItem } from "../kit";
import { LineStateView } from "./LineStateView";

const one = (n: number) => Math.round(n * 10) / 10;
const skeinsOf = (metres: number, brand: string) => (metres > 0 ? Math.ceil(metres / skeinMetres({ brand }) - 1e-9) : 0);

/** A project's floss or beads: each colour with what it needs, where from, its state in the project. */
export function ColourTableView({ kind, project, lines, all, canEdit, flash, labelOf, rowActions, subDialog, onFlip }: {
  kind: "floss" | "beads";
  project: Project;
  lines: Line<ThreadNeed | BeadNeed>[];
  all: Plan;
  canEdit: boolean;
  /** `project|colour` keys flashing now. */
  flash: ReadonlySet<string>;
  /** A colour's name by its id (a stand-in). */
  labelOf: (ref: string) => string;
  /** The ⋯ menu of a colour's row. */
  rowActions: (l: Line<ThreadNeed | BeadNeed>) => MenuItem[];
  /** The stand-in dialog, while it's open. */
  subDialog: ReactNode;
  onFlip: (ref: string, now: Source) => void;
}) {
  const t = useTranslations("projectsPage");
  const amount = (n: number, need: ThreadNeed | BeadNeed) => (kind === "floss" ? (n ? t("metres", { n: one(n), skeins: skeinsOf(n, need.brand) }) : "—") : n ? t("beadsN", { n: Math.ceil(n) }) : "—");
  return (
    <>
    <Table edge="card" className={s.needsTable} testId={`project-${kind}`} columns={[{ label: t("colour") }, { label: t("needs"), num: true }, { label: t("from") }, { label: t("stash") }, {}]}>
        {lines.map((l) => {
          const n = l.need, need = "metres" in n ? n.metres : n.beads;
          return (
            <tr key={n.ref} className={cx(flash.has(`${project.id}|${n.ref}`) && s.flash)}>
              <td>
                <ColourCell hex={n.hex} label={`${n.brand} ${n.code}`} name={n.name !== n.code ? n.name : undefined} round={kind === "beads"} title={n.name} />
                {l.sub && <span className={s.subChip} data-testid="sub-chip">→ {labelOf(l.sub)}</span>}
              </td>
              <td className={numClass}>{amount(need, n)}</td>
              <td>
                <button type="button" className={cx(s.from, l.source === "stash" && s.fromStash)} disabled={!canEdit || !!l.sub} onClick={() => onFlip(n.ref, l.source)} title={t("flip")}>
                  {t(`from_${l.source}`)}{l.source === "kit" && l.want > 0 ? ` + ${kind === "floss" ? t("metresOnly", { n: one(l.want) }) : t("beadsN", { n: Math.ceil(l.want) })}` : ""}
                </button>
              </td>
              <td><LineStateView kind={kind} line={l} project={project} all={all} /></td>
              <td className={s.rowMenu}>
                {canEdit && (
                  <Menu className={iconButtonClass({ kind: "more" })} title={t("moreFor", { name: `${n.brand} ${n.code}` })} label="⋯" items={rowActions(l)} />
                )}
              </td>
            </tr>
          );
        })}
    </Table>
    {subDialog}
    </>
  );
}
