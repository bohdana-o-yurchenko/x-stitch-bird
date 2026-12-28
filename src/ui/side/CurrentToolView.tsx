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
  const words = entry ? entry : { title: t("noEntry"), sub: t("noEntryHint") };
  return (
    <section className={s.current} aria-label={t("title")} data-testid="current-tool">
      <div className={s.currentHead}>
        <h3>{t("title")}</h3>
        <HelpLink to="draw#pencil" />
        <span className={s.spacer} />
        {usesEntry && (
          <span className={s.how}>
            <span data-testid="current-tool-name">{name}{kbd}</span> {notes.join(", ")}
          </span>
        )}
      </div>
      {usesEntry ? (
        <div className={s.currentRow}>
          {slot ? sign(44) : <span className={s.badge} />}
          <div className={s.words}>
            <div className={s.name}>{words.title}</div>
            <div className={s.note}>{words.sub.replaceAll(" · ", ", ")}</div>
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
