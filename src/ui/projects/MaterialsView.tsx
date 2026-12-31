"use client";

import { useCallback, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import type { CustomColor } from "@/core/pattern/types";
import type { Line, ProjectPlan } from "@/core/projects/plan";
import type { BeadNeed, Category, Needs, Project, Source, ThreadNeed } from "@/core/projects/projects";
import { SourcePick } from "../common/SourcePick";
import { Modal, ui } from "../common/widgets";
import s from "./materials.module.css";
import { Button, Card, cx, Field, Icon, type IconName, Meter, motion, Moving, Notice, NumberField, Placeholder } from "../kit";
import { ColourRows } from "./ColourRows";
import { Group } from "../common/Group";
import { ReadinessBar, ReadinessPick } from "../common/ReadinessStrip";
import type { useMaterials } from "./useMaterials";

/** Where the parts of what's to buy go: what's on its way into one group, each table's sum into the bar at the end. */
export interface BuyPlaces {
  way: HTMLElement | null;
  sum: HTMLElement | null;
}

const SIGN: Record<Category, IconName> = { fabric: "cloth", floss: "spool", beads: "bead" };

/** The project is on a fabric, count or base of its own (not as its pattern says). */
const isChanged = (p: Project) => !!(p.fabric.ref || p.fabric.base || p.fabric.count !== undefined || p.fabric.thickness !== undefined);

/** Where a category comes from, on its group's line: kit | stash (switching it resets its colours' own switches). */
function SourceSwitch({ pp, c, canEdit, onSource }: { pp: ProjectPlan; c: Category; canEdit: boolean; onSource: (c: Category, v: Source | "own") => void }) {
  const t = useTranslations("projectsPage");
  const p = pp.project;
  return (
    <SourcePick testId={`source-${c}`} what={t(`cat_${c}`)} own={c === "fabric" && !!p.fabric.base} value={c === "fabric" ? p.fabric.from : p.sources[c]} disabled={!canEdit} onChange={(v) => onSource(c, v)} />
  );
}

export function MaterialsView({ pp, canEdit, m, end, fabricLine, renderTable, renderExtras, tools, dialogs, onStart, onKitted }: {
  pp: ProjectPlan;
  canEdit: boolean;
  m: ReturnType<typeof useMaterials>;
  /** The right end of the tabs' line: All / To buy stands there. */
  end: HTMLElement | null;
  /** The fabric's row (connected part). */
  fabricLine: (places: BuyPlaces) => ReactNode;
  /** A colour table (connected part). */
  renderTable: (kind: "floss" | "beads", lines: Line<ThreadNeed | BeadNeed>[], places: BuyPlaces) => ReactNode;
  renderExtras: (places: BuyPlaces) => ReactNode;
  /** Copy and CSV, while only what's to buy is shown. */
  tools: ReactNode;
  /** The dialogs, while one is open. */
  dialogs: ReactNode;
  onStart?: () => void;
  onKitted?: () => void;
}) {
  const t = useTranslations("projectsPage");
  const tr = useTranslations("readiness");
  const p = pp.project;
  const manual = !!p.needs?.manual;
  const { buying, has, setSource: onSource, setTaking: onTake, readiness: r } = m;
  const [way, setWay] = useState<HTMLElement | null>(null);
  const [sum, setSum] = useState<HTMLElement | null>(null);
  const [coming, setComing] = useState(0);
  const onWay = useCallback((ul: HTMLUListElement | null) => {
    setWay(ul);
    if (!ul) return;
    const watch = new MutationObserver(() => setComing(ul.childElementCount));
    watch.observe(ul, { childList: true });
    return () => watch.disconnect();
  }, []);
  const places = { way, sum };
  const kitFabric = !!pp.fabric && manual && pp.fabric.source === "kit" && !pp.fabric.need.w && !isChanged(p);
  return (
    // what is bought, ordered, taken from elsewhere goes to its place, from one group to another; another view is simply there
    <Moving className={s.materials} by={m.places} view={m.filter}>
      {m.strip && end && createPortal(<ReadinessPick r={r} filter={m.filter} onFilter={m.setFilter} />, end)}
      {m.strip && !buying && (
        <div data-testid="readiness">
          {p.status === "wish"
            // nothing is set aside for a wish: what would be there, what would be missing
            ? <Meter size="big" label={tr("materials")} value={r.ready} coming={r.coming} max={r.total} left={tr("haveOf", { ready: r.ready, total: r.total })}
                right={r.short ? tr("wouldShort", { n: r.short }) : tr("good")} />
            : <ReadinessBar r={r} />}
        </div>
      )}
      {m.strip && !buying && (onKitted || onStart) && (
        <div className={s.next} data-move="next step">
          {onKitted ? <><Button variant="primary" icon="packed" onClick={onKitted} testId="mark-kitted">{t("markKitted")}</Button><span className={ui.hint}>{t("kittedHint")}</span></>
            : <Button variant="primary" icon="needle" onClick={onStart} testId="start-stitching">{t("startStitching")}</Button>}
        </div>
      )}
      {buying && p.status === "wish" && <Notice size="sm" testId="wish-note">{t("wishBuyHint")}</Notice>}
      {m.nothing && <Placeholder art="done" className={cx(motion.fadeIn, motion.after)} testId="nothing-to-buy" title={t("allSetAllTitle")} hint={t("allSetHint")} />}
      {pp.fabric && (!buying || has.fabric) && (
        <div className={s.part}>
          <Group title={t("cat_fabric")} icon={SIGN.fabric} testId="project-fabric" tools={buying ? undefined : <SourceSwitch pp={pp} c="fabric" canEdit={canEdit} onSource={onSource} />}>
            {kitFabric ? <p className={ui.hint} data-move="hint fabric">{t("allFromKit")}</p> : fabricLine(places)}
          </Group>
        </div>
      )}
      {(["floss", "beads"] as const).map((c) => {
        const lines = (c === "floss" ? pp.threads : pp.beads) as Line<ThreadNeed | BeadNeed>[];
        if (buying ? !has[c] : !lines.length && !manual) return null;
        // a kit with nothing typed: it brings everything; one colour can still be taken from the stash
        const allKit = !lines.length && p.sources[c] === "kit";
        return (
          <div key={c} className={s.part}>
            <Group title={t(`cat_${c}`)} icon={SIGN[c]} info={buying || !lines.length ? undefined : m.summary(lines)} testId={`card-${c}`}
              tools={buying ? undefined : <>
                {manual && canEdit && (p.sources[c] === "kit"
                  ? <Button onClick={() => onTake(c)} testId={`take-${c}`}>{t("takeFromStash")}</Button>
                  : <Button icon="edit" testId="edit-colours" onClick={() => m.setEditing(true)}>{t("editColours")}</Button>)}
                <SourceSwitch pp={pp} c={c} canEdit={canEdit} onSource={onSource} />
              </>}>
              {lines.length > 0 ? renderTable(c, lines, places)
                : <p className={ui.hint} data-move={`hint ${c}`}>{allKit ? t("allFromKit") : t("noColoursYet")}</p>}
            </Group>
          </div>
        );
      })}
      {renderExtras(places)}
      {buying && (
        <div className={cx(s.part, s.way)}>
          <Group title={t("onTheWay")} icon="truck" count={coming} testId="on-the-way">
            <ul className={s.list} ref={onWay} />
          </Group>
        </div>
      )}
      {tools && (
        <div data-move="total"><Card block>
          <div className={s.total}>
            <Icon name="cart" size="sm" />
            <b>{t("toBuyTogether")}</b>
            <span className={s.sums} ref={setSum} />
            <span className={s.buttons}>{tools}</span>
          </div>
        </Card></div>
      )}
      {dialogs}
    </Moving>
  );
}

/** One or a few colours of a kit's taken from the stash instead (typed: code and amount). */
export function TakeDialogView({ kind, own, onSave, onClose }: { kind: "floss" | "beads"; own: readonly CustomColor[]; onSave: (found: (ThreadNeed | BeadNeed)[]) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [items, setItems] = useState<(ThreadNeed | BeadNeed)[]>([]);
  return (
    <Modal icon="box" title={t("takeFromStash")} testId="take-from-stash" help="project#kit-or-stash" wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, disabled: !items.length, onClick: () => onSave(items) }]}>
      <p className={ui.hint}>{t("takeHint")}</p>
      <ColourRows kind={kind} items={items} own={own} onChange={setItems} />
    </Modal>
  );
}

export function ExtraDialogView({ kind, now, onSave, onClose }: { kind: "floss" | "beads"; now: number; onSave: (n: number) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [v, setV] = useState(now ? String(now) : "");
  return (
    <Modal narrow icon="box" testId="extra-dialog" title={t("extraTitle")} help="project#kit-or-stash" onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: () => onSave(Math.max(0, Number(v.replace(",", ".")) || 0)) }]}>
      <p className={ui.hint}>{t("extraHint")}</p>
      <Field label={t(kind === "floss" ? "extraMetres" : "extraBeads")}>
        <NumberField testId="extra-amount" unit={t(kind === "floss" ? "unitM" : "unitBeads")} min={0} step={kind === "floss" ? 0.5 : 10} autoFocus value={v} onChange={(v) => setV(v)} />
      </Field>
    </Modal>
  );
}

export function EditColoursView({ needs, own, onSave, onClose }: { needs: Needs; own: readonly CustomColor[]; onSave: (n: Needs) => void; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const [n, setN] = useState(needs);
  return (
    <Modal icon="edit" testId="edit-colours-dialog" title={t("editColoursTitle")} help="project#replace-colour" wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: () => onSave(n) }]}>
      <div>
        <ColourRows card={{ title: t("cat_floss"), icon: SIGN.floss }} kind="floss" items={n.threads} own={own} onChange={(threads: ThreadNeed[]) => setN({ ...n, threads })} />
        <ColourRows card={{ title: t("cat_beads"), icon: SIGN.beads }} kind="beads" items={n.beads} own={own} onChange={(beads: BeadNeed[]) => setN({ ...n, beads })} />
      </div>
    </Modal>
  );
}
