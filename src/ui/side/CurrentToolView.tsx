"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HelpLink } from "../common/HelpLink";
import { cx, Icon, IconButton } from "../kit";
import s from "./side.module.css";
import type { CurrentToolVM } from "./useCurrentTool";

export function CurrentToolView({ icon, name, shortcut, hold, notes, usesEntry, slot, entry, edit, sign }: CurrentToolVM & { /** The entry's sign (`KeyIcon`), so big. */ sign: (size: number) => ReactNode }) {
  const t = useTranslations("current");
  const kbd = !hold && shortcut && <kbd className={s.kbd}>{shortcut}</kbd>;
  const pencil = edit && <IconButton icon="edit" size="sm" label={t("edit")} onClick={edit} />;
  const made = entry?.type && `${entry.type}${entry.name && ","}`;
  return (
    <section className={s.current} aria-label={t("title")} data-testid="current-tool">
      <div className={s.currentHead}>
        <h3>{t("title")}</h3>
        <HelpLink to="draw#pencil" />
        <span className={s.spacer} />
        {usesEntry && (
          <span className={s.how} title={[name, ...notes].join(", ")}>
            <span className={s.whole} data-testid="current-tool-name">{name}{kbd}</span>
            {notes.length > 0 && <span className={s.cut}>{notes.join(", ")}</span>}
          </span>
        )}
      </div>
      {usesEntry ? (
        <div className={s.currentRow}>
          {slot ? sign(44) : <span className={s.badge} />}
          <div className={s.words}>
            <div className={s.line} title={entry ? [entry.title, entry.strands].filter(Boolean).join(", ") : undefined}>
              <span className={cx(s.name, s.cut)}>{entry ? entry.title : t("noEntry")}</span>
              {entry?.strands && <span className={cx(s.note, s.whole)}>{entry.strands}</span>}
            </div>
            <div className={cx(s.note, s.line)} title={entry ? [entry.type, entry.name].filter(Boolean).join(", ") : undefined}>
              {made && <span className={s.made}>{made}</span>}
              <span className={s.cut}>{entry ? entry.name : t("noEntryHint")}</span>
            </div>
          </div>
          {pencil}
        </div>
      ) : (
        <div className={s.currentRow}>
          <span className={s.badge}><Icon name={icon} /></span>
          <div className={s.words}>
            <div className={s.name} data-testid="current-tool-name">{name}{kbd}</div>
            {notes.length > 0 && <div className={s.note}>{notes.join(", ")}</div>}
          </div>
          {slot && <span className={cx(s.dim)} title={entry?.title}>{sign(28)}</span>}
          {pencil}
        </div>
      )}
    </section>
  );
}
