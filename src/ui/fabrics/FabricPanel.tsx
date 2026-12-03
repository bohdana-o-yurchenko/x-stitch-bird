"use client";

import { useTranslations } from "next-intl";
import { DMC_BY_CODE, dmcLabel } from "@/core/catalog/catalog";
import { articleName, fabricEntry, lookHex, type Fabric, fabricTitle } from "@/core/fabrics/fabrics";
import { cx, ui } from "../common/widgets";
import { CopyCode, MoreFold, PanelShell } from "../threads/ColourPanel";
import { UNKNOWN_SWATCH } from "../threads/ThreadList";
import s from "../threads/colourPanel.module.css";
import { useMaterialLabel } from "./materialLabel";

/**
 * One fabric (SPEC §15.69), beside the list or as a sheet: its swatch (drawn through DMC), maker, article, count,
 * material; the DMC it looks like; the same colour in the maker's other articles and the article's other colours —
 * each can be picked. `extra`: what other features add (the stash's amounts).
 */
export function FabricPanel({ fabric, sheet, all, onPick, onClose, onDuplicate, onEdit, onDelete, extra }: {
  fabric: Fabric;
  sheet: boolean;
  /** Every fabric of the page (catalogue and own), for the related ones. */
  all: readonly Fabric[];
  onPick: (f: Fabric) => void;
  onClose: () => void;
  onDuplicate: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  extra?: React.ReactNode;
}) {
  const t = useTranslations("fabricsPage");
  const f = fabric, hex = lookHex(f.look);
  const sameColour = all.filter((x) => x.maker === f.maker && x.code === f.code && x.id !== f.id && !x.own);
  const article = all.filter((x) => x.maker === f.maker && x.line === f.line && x.count === f.count && x.article === f.article && x.own === f.own);
  const material = useMaterialLabel();
  const facts = [t(`type_${f.type}`), t("perCm", { ct: f.count, cm: Math.round((f.count / 2.54) * 10) / 10 }), material(f.material)].filter(Boolean).join(" · ");

  const chip = (x: Fabric, label: string, sub: string) => {
    const e = fabricEntry(x);
    return (
      <button key={x.id} type="button" className={s.chip} onClick={() => onPick(x)} title={label}>
        <span className={cx(s.dot, !x.look && UNKNOWN_SWATCH)} style={{ backgroundColor: e.hex }} />
        <span className={s.chipText}>
          <b>{label}</b>
          <small>{sub}</small>
        </span>
      </button>
    );
  };

  return (
    <PanelShell sheet={sheet} label={`${articleName(f)} ${f.code}`} bodyKey={f.id} onClose={onClose} testId="fabric-panel">
      <div className={cx(s.swatch, !hex && UNKNOWN_SWATCH)} style={{ backgroundColor: fabricEntry(f).hex }} />
      <div className={s.head}>
        <h2>
          <CopyCode text={fabricTitle(f)} />
          {f.own && <span className={s.yours}>{t("yours")}</span>}
        </h2>
        <p className={s.name}>
          {f.colourName && f.colourName !== f.code ? f.colourName : ""}
          {f.article && <>{f.colourName && f.colourName !== f.code ? " · " : ""}<CopyCode text={f.article} show={t("article", { n: f.article })} /></>}
        </p>
        <p className={s.facts}><span>{facts}</span></p>
      </div>

      <div className={s.actions}>
        {onEdit && <button type="button" className={cx(ui.btn, ui.sm)} onClick={onEdit}>{t("change")}</button>}
        <button type="button" className={cx(ui.btn, ui.sm)} onClick={onDuplicate}>{t("duplicate")}</button>
        {onDelete && <button type="button" className={cx(ui.btn, ui.sm, ui.ghost, s.delete)} onClick={onDelete}>{t("delete")}</button>}
      </div>
      {extra}

      <MoreFold title={t("moreAbout")} testId="fabric-more">
      <section className={s.section} data-testid="fabric-look">
        <h3>{t("looksLike")}</h3>
        {!f.look ? (
          <p className={ui.hint}>{t("lookUnknown")}</p>
        ) : "hex" in f.look ? (
          <p className={ui.hint}>{t("lookOwn", { hex: f.look.hex })}</p>
        ) : (
          <div className={s.chips}>
            {f.look.dmc.map((code) => {
              const d = DMC_BY_CODE.get(code);
              return (
                <span key={code} className={s.chip}>
                  <span className={s.dot} style={{ background: d?.hex }} />
                  <span className={s.chipText}>
                    <b>DMC {dmcLabel(code)}</b>
                    <small>{d?.name}</small>
                  </span>
                </span>
              );
            })}
            {f.look.dmc.length > 1 && <span className={s.tag}>{t("blend")}</span>}
          </div>
        )}
        {f.look && !f.own && !f.checked && <p className={ui.hint}>{t("notChecked")}</p>}
      </section>

      {sameColour.length > 0 && (
        <section className={s.section} data-testid="fabric-same-colour">
          <h3>{t("sameColour")}</h3>
          <div className={s.chips}>{sameColour.map((x) => chip(x, `${x.line} ${x.count} ct`, x.article ? t("article", { n: x.article }) : x.maker))}</div>
        </section>
      )}
      {article.length > 1 && (
        <section className={s.section}>
          <h3>{t("otherColours")}</h3>
          <div className={s.ladder} data-testid="fabric-colours">
            {article.map((x) => {
              const e = fabricEntry(x);
              return (
                <button key={x.id} type="button" className={cx(s.step, x.id === f.id && s.here, !x.look && UNKNOWN_SWATCH)} style={{ backgroundColor: e.hex }} onClick={() => onPick(x)} title={`${x.code}${x.colourName ? ` ${x.colourName}` : ""}`} aria-label={x.code} aria-current={x.id === f.id || undefined}>
                  <span style={{ color: e.ink }}>{x.code}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
      </MoreFold>
    </PanelShell>
  );
}
