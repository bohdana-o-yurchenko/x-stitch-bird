"use client";

import { useTranslations } from "next-intl";
import { sideStyles } from "../common/sideStyles";
import { cx, ui } from "../common/widgets";
import { Button, Checkbox, IconButton, Select } from "../kit";
import { Section } from "./Section";
import s from "./side.module.css";
import type { ChecksPanelVM } from "./useChecksPanel";

/** Lines shown per group; the rest are reached with ‹ ›. */
const SHOWN = 100;

export function ChecksPanelView({ o, change, anyOn, current, at, line, groups, found, toggle, runChecks, close, prev, next, go, ignore }: ChecksPanelVM) {
  const t = useTranslations("checks");
  return (
    <Section id="checks" title={t("heading")} testId="checks-panel">
      <div className={s.section}>
        <Checkbox onChange={(v) => change({ ...o, holes: { ...o.holes, on: v } })} checked={o.holes.on}>
          <span className={s.checkName}>{t("holes")}</span>
          <Select label={t("holesSize")} value={o.holes.max} disabled={!o.holes.on} onChange={(v) => change({ ...o, holes: { ...o.holes, max: Number(v) as 1 | 2 | 3 | 10 } })}>
            {[1, 2, 3, 10].map((n) => <option key={n} value={n}>{t("upTo", { count: n })}</option>)}
          </Select>
        </Checkbox>
        <p className={cx(ui.hint, s.checkHint)}>{t("holesHint")}</p>
        <Checkbox onChange={(v) => change({ ...o, lone: { ...o.lone, on: v } })} checked={o.lone.on}>
          <span className={s.checkName}>{t("lone")}</span>
        </Checkbox>
        <p className={cx(ui.hint, s.checkHint)}>{t("loneHint")}</p>
        {o.lone.on && (
          <>
            <label className={cx(s.checkSub, s.checkField)}>
              <span>{t("loneSize")}</span>
              <Select value={o.lone.max} testId="lone-size" onChange={(v) => change({ ...o, lone: { ...o.lone, max: Number(v) as 1 | 2 } })}>
                {[1, 2].map((n) => <option key={n} value={n}>{t("loneCount", { count: n })}</option>)}
              </Select>
            </label>
            <label className={cx(s.checkSub, s.checkField)}>
              <span>{t("loneReach")}</span>
              <Select value={o.lone.reach ?? 1} testId="lone-reach" onChange={(v) => change({ ...o, lone: { ...o.lone, reach: Number(v) as 1 | 2 | 3 } })}>
                {[1, 2, 3].map((n) => <option key={n} value={n}>{t("loneReachN", { count: n })}</option>)}
              </Select>
            </label>
            <Checkbox onChange={(v) => change({ ...o, lone: { ...o.lone, alone: v } })} checked={o.lone.alone} className={s.checkSub}>
              {t("loneAlone")}
            </Checkbox>
          </>
        )}
        <Checkbox onChange={(v) => change({ ...o, symmetry: { on: v } })} checked={o.symmetry.on}>
          <span className={s.checkName}>{t("symmetry")}</span>
        </Checkbox>
        <p className={cx(ui.hint, s.checkHint)}>{t("symmetryHint")}</p>
        <div className={ui.row}>
          <Button variant="primary" size="sm" disabled={!anyOn} testId="checks-run" onClick={runChecks}>{t("run")}</Button>
          {found && <Button size="sm" onClick={close}>{t("close")}</Button>}
        </div>

        {found && (
          <div className={s.findings} data-testid="checks-results">
            {found.stale && <p className={ui.warn}>{t("stale")}</p>}
            {found.count ? (
              <div className={s.findingsNav}>
                <span className={s.findingsCount}>{t("found", { count: found.count })}</span>
                <Button size="sm" aria-label={t("prev")} title={t("prev")} onClick={prev}>‹</Button>
                <span className={s.findingsAt} data-testid="checks-position">{at >= 0 ? `${at + 1} / ${found.count}` : `– / ${found.count}`}</span>
                <Button size="sm" aria-label={t("next")} title={t("next")} onClick={next}>›</Button>
              </div>
            ) : (
              <p className={s.findingsNone}>{t("none")}</p>
            )}
            {groups.map(({ g, open, items }) => (
              <section key={g} data-check-group={g}>
                <button type="button" className={sideStyles.groupHead} aria-expanded={open} onClick={() => toggle(g)}>
                  <span className={cx(s.chevron, open && s.open)} />
                  {t(`group.${g}`)}
                  <span className={sideStyles.count}>{items.length}</span>
                </button>
                {open && (
                  <ul className={s.findingList}>
                    {items.slice(0, SHOWN).map(({ f, i }) => (
                      <li key={f.id} className={cx(i === at && s.findingOn)}>
                        <button type="button" ref={i === at ? current : undefined} className={s.findingGo} onClick={() => go(i)}>{line(f)}</button>
                        <IconButton label={t("ignore")} onClick={() => ignore(f.id)}>✕</IconButton>
                      </li>
                    ))}
                    {items.length > SHOWN && <li className={ui.hint}>{t("more", { count: items.length - SHOWN })}</li>}
                  </ul>
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </Section>
  );
}
