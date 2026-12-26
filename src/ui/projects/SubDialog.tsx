"use client";

import { useTranslations } from "next-intl";
import { libraryColor } from "@/core/catalog/catalog";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { CustomColor } from "@/core/pattern/types";
import type { Plan } from "@/core/projects/plan";
import type { BeadNeed, Project, ThreadNeed } from "@/core/projects/projects";
import { ColourPickList } from "../common/ColourPickList";
import { Modal, cx, ui } from "../common/widgets";
import sw from "./swap.module.css";
import { Button, ButtonGroup, GroupItem, ModalClose, ModalFoot, Tag, Swatch } from "../kit";
import { useColourPick, type ColourPick, type PickKind } from "./useColourPick";

/**
 * Another colour for one of a project's (SPEC §15.78): floss or beads (a bead can be stitched as a cross, a cross as
 * a bead) — the colour picker below.
 */
export function SubDialog({ kind: table, need, all, project, own, onPick, onClose }: {
  /** The table the colour is in: what it's stitched as now. */
  kind: "floss" | "beads";
  need: ThreadNeed | BeadNeed;
  all: Plan;
  project: Project;
  own: readonly CustomColor[];
  onPick: (ref: string) => void;
  onClose: () => void;
}) {
  const t = useTranslations("projectsPage");
  // what the pattern has (a bead or floss), whatever it's stitched as now
  const own0 = own.find((c) => c.id === need.ref);
  const original: PickKind = libraryColor(need.ref)?.kind === "bead" || own0?.kind === "bead" || (!libraryColor(need.ref) && !own0 && table === "beads") ? "bead" : "thread";
  return (
    <ColourPickDialog title={t("subTitle", { colour: `${need.brand} ${need.code}` })} help="project#replace-colour" kind={original} switchable target={need} held={all.held} own={own} project={{ id: project.id, fabric: project.needs?.fabric }}
      pickLabel={(e) => t("subUse", { colour: e ? `${e.brand} ${e.code}` : "" })}
      onPick={(e) => onPick(e.id)} onClose={onClose} />
  );
}

/**
 * A colour picked from everything there is (SPEC §15.78): floss or beads (`switchable`), a search. With a `target`
 * (the colour being replaced): its figures, the closest ones (the stash's first), a brand and *Only my stash* filter
 * and the whole list nearest first. Without one (adding): the brands' tree and the list.
 */
export function ColourPickDialog({ title, help, kind: first, switchable, target: of, held, own, project, pickLabel, onPick, onClose }: {
  title: string;
  /** The question about it in the help. */
  help: string;
  kind: PickKind;
  switchable?: boolean;
  target?: ColourPick["of"];
  held?: ColourPick["held"];
  own: ColourPick["own"];
  project?: ColourPick["project"];
  pickLabel: (e: ColorEntry | null) => string;
  onPick: (e: ColorEntry) => void;
  onClose: () => void;
}) {
  const t = useTranslations("projectsPage");
  const tt = useTranslations("threadsPage");
  const c = useColourPick({ kind: first, own, of, held, project });
  const { kind, picked } = c;
  const pick = (e: ColorEntry) => {
    onPick(e);
    onClose();
  };
  const label = (e: ColorEntry) => `${e.brand} ${e.code}`;
  const summary = !of ? null : !picked || !c.cover ? t("subPick")
    : t(c.cover.short ? (c.cover.inStash ? "subSumShort" : "subSumNone") : "subSumAll", { colour: label(picked), have: c.cover.inStash ?? "", short: c.cover.short ?? "" });

  return (
    <Modal title={title} help={help} wide={!!of} full={!of} onClose={onClose}
      {...(of ? {
        foot: (
          <ModalFoot>
            <span className={sw.summary} data-testid="sub-summary">{summary}</span>
            <ModalClose>{t("cancel")}</ModalClose>
            <Button variant="primary" disabled={!picked} onClick={() => picked && pick(picked)} testId="sub-use">{picked ? pickLabel(picked) : t("subPick")}</Button>
          </ModalFoot>
        ),
      } : { buttons: [{ label: t("cancel") }, { label: picked ? pickLabel(picked) : t("subPick"), primary: true, disabled: !picked, onClick: () => picked && onPick(picked) }] })}>
      <ColourPickList kind={kind} layout={of && c.replaced ? "filters" : "tree"}
        tools={switchable && <ButtonGroup label={title}>
          {(["thread", "bead"] as const).map((k) => (
            <GroupItem key={k} on={kind === k} onClick={() => c.setKind(k)} testId={`sub-kind-${k}`}>{t(k === "thread" ? "floss" : "beads")}</GroupItem>
          ))}
        </ButtonGroup>}
        header={of && c.replaced && (
          <>
            <div className={sw.replaced} title={t("subHint")} data-testid="sub-replaced">
              <Swatch size={40} hex={of.hex} />
              <span>
                <b>{`${of.brand} ${of.code}`}</b> <small>{of.name}</small>
                <span className={sw.figures}>
                  {t("subNeeds", { a: c.replaced.needs })}{c.replaced.skeins !== null && ` · ${t("subSkeins", { n: c.replaced.skeins })}`} · {t("subInStash", { a: c.replaced.have })} · {t("subShort", { a: c.replaced.short })}
                </span>
              </span>
            </div>
            {kind !== first && <p className={sw.as}>{t(kind === "thread" ? "subAsCross" : "subAsBead")}</p>}
            {c.closest.length > 0 && (
              <section>
                <h4 className={sw.title}>{t("subClosest", { colour: `${of.brand} ${of.code}` })}</h4>
                <ul className={sw.closest} data-testid="sub-list">
                  {c.closest.map((x) => {
                    const free = c.freeText(x.entry.id);
                    return (
                      <li key={x.entry.id}>
                        <button type="button" className={cx(sw.option, picked?.id === x.entry.id && sw.on)} aria-pressed={picked?.id === x.entry.id}
                          onClick={() => c.setPicked(x.entry)} onDoubleClick={() => pick(x.entry)} data-testid="sub-pick">
                          <Swatch size={24} hex={x.entry.hex} />
                          <span className={sw.name}><b>{label(x.entry)}</b> <small>{x.entry.name}</small></span>
                          <small className={sw.how}>{x.how === "chart" ? tt("how_chart") : tt(`close_${x.how}`)}</small>
                          <span className={sw.free}><Tag tone={free ? "accent" : "default"}>{free ? t("subFree", { a: free }) : t("subToBuy")}</Tag></span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </>
        )}
        items={c.shown} brands={c.brands} brand={c.brand} onBrand={c.setBrand} series={c.series} onSeries={c.setSeries} seriesOf={c.seriesOfBrand}
        query={c.query} onQuery={c.setQuery} inStash={c.inStash} onInStash={c.setInStash} stashCount={c.stashCount}
        picked={picked?.id ?? null} onPick={(i) => c.setPicked(i.entry)} onOpen={(i) => pick(i.entry)} rowNote={(i) => c.freeText(i.entry.id)}
        empty={of
          ? <p className={sw.empty}>{tt("noMatch")} <Button size="sm" onClick={c.clear} testId="sub-clear">{t("subClear")}</Button></p>
          : <p className={ui.hint}>{tt("noMatch")}</p>} />
      {!of && !picked && <p className={ui.hint}>{t("subChoose")}</p>}
    </Modal>
  );
}
