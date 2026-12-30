"use client";

import { useTranslations } from "next-intl";
import { Button, Check, Choice, cx, Disclosure, IconButton, Notice, Select } from "../kit";
import { Group, Section } from "./Section";
import s from "./side.module.css";
import type { ChecksPanelVM } from "./useChecksPanel";

/** Lines shown per group; the rest are reached with ‹ ›. */
const SHOWN = 100;

export function ChecksPanelView({ o, change, anyOn, current, at, line, groups, found, toggle, runChecks, close, prev, next, go, ignore }: ChecksPanelVM) {
  const t = useTranslations("checks");
  return (
    <Section id="checks" testId="checks-panel">
      <Group>
        <div className={s.checkField}>
          <Check hint={t("holesHint")} onChange={(v) => change({ ...o, holes: { ...o.holes, on: v } })} checked={o.holes.on}>{t("holes")}</Check>
          <Select label={t("holesSize")} value={o.holes.max} disabled={!o.holes.on} onChange={(v) => change({ ...o, holes: { ...o.holes, max: Number(v) as 1 | 2 | 3 | 10 } })}>
            {[1, 2, 3, 10].map((n) => <option key={n} value={n}>{t("upTo", { count: n })}</option>)}
          </Select>
        </div>
        <Check hint={t("loneHint")} onChange={(v) => change({ ...o, lone: { ...o.lone, on: v } })} checked={o.lone.on}>{t("lone")}</Check>
        {o.lone.on && (
          <div className={cx(s.settings, s.under)}>
            <Choice label={t("loneSize")} className={cx(s.setting, s.field)}>
              <Select value={o.lone.max} testId="lone-size" onChange={(v) => change({ ...o, lone: { ...o.lone, max: Number(v) as 1 | 2 } })}>
                {[1, 2].map((n) => <option key={n} value={n}>{t("loneCount", { count: n })}</option>)}
              </Select>
            </Choice>
            <Choice label={t("loneReach")} className={cx(s.setting, s.field)}>
              <Select value={o.lone.reach ?? 1} testId="lone-reach" onChange={(v) => change({ ...o, lone: { ...o.lone, reach: Number(v) as 1 | 2 | 3 } })}>
                {[1, 2, 3].map((n) => <option key={n} value={n}>{t("loneReachN", { count: n })}</option>)}
              </Select>
            </Choice>
            <Check onChange={(v) => change({ ...o, lone: { ...o.lone, alone: v } })} checked={o.lone.alone}>
              {t("loneAlone")}
            </Check>
          </div>
        )}
        <Check hint={t("symmetryHint")} onChange={(v) => change({ ...o, symmetry: { on: v } })} checked={o.symmetry.on}>{t("symmetry")}</Check>
        <div className={s.pair}>
          <Button variant="primary" disabled={!anyOn} testId="checks-run" onClick={runChecks}>{t("run")}</Button>
          {found && <Button onClick={close}>{t("close")}</Button>}
        </div>

        {found && (
          <div className={s.findings} data-testid="checks-results">
            {found.stale && <Notice size="sm">{t("stale")}</Notice>}
            {found.count ? (
              <div className={s.row}>
                <span className={cx(s.name, s.words)}>{t("found", { count: found.count })}</span>
                <IconButton icon="back" label={t("prev")} size="sm" onClick={prev} />
                <span className={s.findingsAt} data-testid="checks-position">{at >= 0 ? `${at + 1} / ${found.count}` : `– / ${found.count}`}</span>
                <IconButton icon="right" label={t("next")} size="sm" onClick={next} />
              </div>
            ) : (
              <p className={s.name}>{t("none")}</p>
            )}
            {groups.map(({ g, open, items }) => (
              <section key={g} data-check-group={g}>
                <Disclosure look="bold" label={<>{t(`group.${g}`)} <span className={s.count}>{items.length}</span></>} open={open} onToggle={() => toggle(g)}>
                  <ul className={s.findingList}>
                    {items.slice(0, SHOWN).map(({ f, i }) => (
                      <li key={f.id} className={cx(i === at && s.findingOn)}>
                        <button type="button" ref={i === at ? current : undefined} className={s.findingGo} onClick={() => go(i)}>{line(f)}</button>
                        <IconButton icon="x" size="sm" label={t("ignore")} onClick={() => ignore(f.id)} />
                      </li>
                    ))}
                    {items.length > SHOWN && <li className={s.note}>{t("more", { count: items.length - SHOWN })}</li>}
                  </ul>
                </Disclosure>
              </section>
            ))}
          </div>
        )}
      </Group>
    </Section>
  );
}
