"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HelpLink } from "../common/HelpLink";
import { Icon } from "../common/Icon";
import { cx } from "../common/widgets";
import { KeyEntryForm } from "../dialogs/key-entry/KeyEntryForm";
import { CurrentTool } from "./CurrentTool";
import { KeyPanel } from "./KeyPanel";
import { InSidePanel } from "./Section";
import s from "./side.module.css";
import type { SidePanelVM } from "./useSidePanel";

export function SidePanelView({ all, form, shown, sections, unfolded, height, main, drag, reset, unfold, toggle, panels }: SidePanelVM & { panels: Record<string, ReactNode> }) {
  const t = useTranslations();
  return (
    <div className={s.tools}>
      <div ref={main} className={s.toolMain}>
        {form ? (
          <KeyEntryForm key={form.seq} edit={form.edit} duplicate={form.duplicate} />
        ) : (
          <>
            <CurrentTool />
            <KeyPanel />
            {unfolded && <div className={s.sectionHandle} role="separator" aria-orientation="horizontal" title={t("side.resize")} data-testid="section-resizer" onPointerDown={drag} onDoubleClick={reset} />}
            {sections.length > 0 && (
              <div className={s.sectionStack}>
                {sections.map((x) => {
                  const isOpen = x.id === unfolded?.id;
                  return (
                    <div key={x.id} className={s.stackItem}>
                      <div className={s.stackHeadRow}>
                        <button type="button" className={cx(s.stackHead, isOpen && s.open)} aria-expanded={isOpen} data-testid={`section-${x.id}`} onClick={() => unfold(isOpen ? null : x.id)}>
                          <span className={s.chev} aria-hidden />
                          <span>{t(x.title)}</span>
                        </button>
                        <HelpLink to={x.help} className={s.stackHelp} />
                      </div>
                      {isOpen && (
                        <div className={s.stackBody} style={{ height }}>
                          <InSidePanel.Provider value>{panels[x.id]}</InSidePanel.Provider>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
      <nav className={s.rail} aria-label={t("side.tools")}>
        {all.map((x, n) => [
          // the two groups: used while stitching · about the pattern
          n > 0 && all[n - 1]!.group !== x.group && <span key={`${x.id}-sep`} className={s.railSep} aria-hidden />,
          <button
            key={x.id}
            type="button"
            className={cx(s.railBtn, shown.includes(x.id) && s.on)}
            title={t(x.title)}
            aria-label={t(x.title)}
            aria-pressed={shown.includes(x.id)}
            disabled={!!form}
            data-testid={`rail-${x.id}`}
            data-guide={`side-${x.id}`}
            data-tip-instant
            onClick={() => toggle(x.id)}
          >
            <Icon name={x.icon} size={18} />
          </button>,
        ])}
      </nav>
    </div>
  );
}
