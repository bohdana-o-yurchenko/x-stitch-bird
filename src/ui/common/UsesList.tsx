"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, Link } from "@/i18n/navigation";
import { Async } from "./Async";
import { ui } from "./widgets";
import { panelStyles } from "./materialsStyles";
import { Preview, RowsSkeleton } from "../kit";

/** The designs a material's panel lists (null: not read yet); `instead`: what's shown in their place (its projects). */
export function UsesList({ title, items, empty, preview, testId, instead }: {
  title: string;
  items: PatternSummary[] | null;
  empty: string;
  /** A pattern's picture (a link or data: URL), or null. */
  preview: (p: PatternSummary) => Promise<string | null>;
  testId: string;
  instead?: ReactNode;
}) {
  return (
    <section className={panelStyles.section} data-testid={testId}>
      <h3>{title}</h3>
      {instead ? instead : (
        <Async data={items} skeleton={<RowsSkeleton rows={3} thumb={44} height={56} />}
          isEmpty={(l) => !l.length} empty={<p className={ui.hint}>{empty}</p>}>
          {(patterns) => <ul className={panelStyles.patterns}>{patterns.map((p) => <UsesRow key={p.id} p={p} preview={preview} />)}</ul>}
        </Async>
      )}
    </section>
  );
}

/** A pattern that uses the colour (or the special stitch): its picture, name and size — opens it in the editor. */
export function UsesRow({ p, preview }: { p: PatternSummary; preview: (p: PatternSummary) => Promise<string | null> }) {
  const t = useTranslations("threadsPage");
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void preview(p).then((u) => live && setSrc(u));
    return () => {
      live = false;
    };
  }, [p, preview]);
  return (
    <li>
      <Link className={panelStyles.pattern} href={{ pathname: EDITOR, query: { open: p.id } }}>
        <Preview className={panelStyles.thumb} src={src} />
        <span className={panelStyles.patternText}>
          <b>{p.name}</b>
          <small>{t("patternSize", { w: p.w, h: p.h })}</small>
        </span>
        <span className={panelStyles.go} aria-hidden>→</span>
      </Link>
    </li>
  );
}
