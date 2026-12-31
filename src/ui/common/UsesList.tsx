"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { PatternSummary } from "@/editor/types";
import { EDITOR } from "@/i18n/navigation";
import { Icon, Waiting } from "../kit";
import { Async } from "./Async";
import type { PictureSrc } from "./ItemPicture";
import { ProjectLine } from "./ProjectLine";
import { InUseRow, usesListClass } from "./InUseRow";
import s from "./usesList.module.css";

/** What a material is used in: the designs (null: not read yet), or `instead` one's projects, as `InUseRow`s in a <ul>. */
export function UsesList({ title, items, failed, onRetry, empty, preview, testId, instead }: {
  title: string;
  items: PatternSummary[] | null;
  /** They couldn't be read: said in a line, with Try again. */
  failed?: boolean;
  onRetry?: () => void;
  empty: string;
  /** A pattern's picture (a link or data: URL), or null. */
  preview: (p: PatternSummary) => Promise<string | null>;
  testId: string;
  instead?: ReactNode;
}) {
  const t = useTranslations("threadsPage");
  return (
    <section data-testid={testId}>
      <h3 className={s.title}><Icon name={instead ? "hoop" : "grid"} />{title}</h3>
      {instead ? instead : (
        <Async data={items} failed={failed} onRetry={onRetry} errorLine errorTitle={t("patternsUnread")} waiting={<Waiting size="sm" height={144} />}
          isEmpty={(l) => !l.length} empty={<p className={s.none}>{empty}</p>}>
          {(patterns) => <ul className={usesListClass}>{patterns.map((p) => <DesignUse key={p.id} p={p} preview={preview} />)}</ul>}
        </Async>
      )}
    </section>
  );
}

/** A design that uses the colour (or the special stitch): its picture, name and size — opens it in the editor. */
function DesignUse({ p, preview }: { p: PatternSummary; preview: (p: PatternSummary) => Promise<string | null> }) {
  const t = useTranslations("threadsPage");
  const [src, setSrc] = useState<PictureSrc>(undefined);
  useEffect(() => {
    let live = true;
    void preview(p).then((u) => live && setSrc(u));
    return () => {
      live = false;
    };
  }, [p, preview]);
  return <InUseRow href={{ pathname: EDITOR, query: { open: p.id } }} name={p.name} src={src} line={<ProjectLine rest={[t("patternSize", { w: p.w, h: p.h })]} />} />;
}
