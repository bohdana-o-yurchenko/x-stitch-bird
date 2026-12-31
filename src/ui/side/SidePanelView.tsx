"use client";

import { Fragment, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HelpLink } from "../common/HelpLink";
import { KeyEntryForm } from "../dialogs/key-entry/KeyEntryForm";
import { cx, Icon, IconButton, motion, Room, Step, useBecame } from "../kit";
import { CurrentTool } from "./CurrentTool";
import { KeyPanel } from "./KeyPanel";
import s from "./side.module.css";
import type { SidePanelVM } from "./useSidePanel";

export function SidePanelView({ all, form, shown, section, height, main, drag, reset, toggle, panels }: SidePanelVM & { panels: Record<string, ReactNode> }) {
  const t = useTranslations();
  const changed = useBecame(section?.id);
  return (
    <div className={s.tools} data-hints="quick">
      <div ref={main} className={s.toolMain}>
        {/* the form is a step deeper than the key: it takes the whole panel, the bar of signs too */}
        <Step fill by={form ? `form ${form.seq}` : "key"} way={form ? 1 : -1}>
          {form ? <KeyEntryForm edit={form.edit} duplicate={form.duplicate} /> : (
            <>
              <CurrentTool />
              <KeyPanel />
              <Room open={!!section} className={s.open}>
                {section && (
                  <div className={s.opened}>
                    <div className={s.sectionHandle} role="separator" aria-orientation="horizontal" title={t("side.resize")} data-testid="section-resizer" onPointerDown={drag} onDoubleClick={reset} />
                    <div className={s.openHead} data-testid={`section-${section.id}`}>
                      <span key={section.id} className={cx(s.openName, changed && motion.fadeIn)}>
                        <Icon name={section.icon} />
                        <h3 className={s.title}>{t(section.title)}</h3>
                        <HelpLink to={section.help} />
                      </span>
                      <span className={s.spacer} />
                      <IconButton icon="x" size="sm" label={t("common.close")} onClick={() => toggle(section.id)} />
                    </div>
                    <div className={s.openBody} style={{ height }}><Step by={section.id} way={0}>{panels[section.id]}</Step></div>
                  </div>
                )}
              </Room>
              <nav className={s.rail} aria-label={t("side.tools")}>
                {all.map((x, n) => (
                  <Fragment key={x.id}>
                    {/* the two groups: used while stitching · about the pattern */}
                    {n > 0 && all[n - 1]!.group !== x.group && <span className={s.railSep} aria-hidden />}
                    <IconButton icon={x.icon} size="sm" label={t(x.title)} pressed={shown.includes(x.id)} testId={`rail-${x.id}`} data-guide={`side-${x.id}`} onClick={() => toggle(x.id)} />
                  </Fragment>
                ))}
              </nav>
            </>
          )}
        </Step>
      </div>
    </div>
  );
}
