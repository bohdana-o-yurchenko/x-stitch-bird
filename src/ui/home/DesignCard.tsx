"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { ListRow } from "../common/ListRow";
import { Tile, usePreview } from "../common/Tiles";
import { formatAgo, formatNumber } from "../kit";
import { DesignMenu } from "./DesignMenu";
import { useDesignDetails } from "./useDesignDetails";
import { openHref, useOpenDesign, type DesignProps } from "./useDesignMenu";
import s from "./home.module.css";

/** "2 hours ago", in the page's language. */
function useAgo(time: number): string {
  const locale = useLocale();
  // "now" as the page was opened: a time shown doesn't change under the reader
  const [now] = useState(Date.now);
  return formatAgo(time, now, locale);
}

/** What a design is, in one line (SPEC §15.83): its designer, size, colours and crosses, when it was changed. */
export function DesignLine({ p, lib }: { p: PatternSummary; lib: Library }) {
  const t = useTranslations("home");
  const locale = useLocale();
  const d = useDesignDetails(lib, p);
  const ago = useAgo(p.updatedAt);
  const n = (v: number) => formatNumber(v, locale);
  return <span className={s.lineFact} data-testid="home-facts">{[p.designer, t("size", { w: p.w, h: p.h }), d && t("factColours", { colours: d.colours, stitches: n(d.stitches) }), t("factEdited", { when: ago })].filter(Boolean).join(" · ")}</span>;
}

/** Gallery: the picture, the name, when it was changed. */
export function DesignCard(props: DesignProps) {
  const { p, lib, onlyHere } = props;
  const t = useTranslations("home");
  const src = usePreview(lib, p);
  const ago = useAgo(p.updatedAt);
  const open = useOpenDesign(lib);
  return (
    <Tile href={openHref(p)} onOpen={open(p)} src={src} overlay={t("size", { w: p.w, h: p.h })} title={p.name} label={t("open", { name: p.name })} testId="home-pattern"
      sub={onlyHere ? <span className={s.warn}>{t("onlyHereChip")}</span> : ago}
      menu={<DesignMenu {...props} />} />
  );
}

/** List (SPEC §15.37, §15.83): a row as Projects' — the picture, the name, one line of what it is; ⋯. All of it opens it. */
export function DesignRow(props: DesignProps) {
  const { p, lib, onlyHere } = props;
  const t = useTranslations("home");
  const src = usePreview(lib, p);
  const open = useOpenDesign(lib);
  return (
    <ListRow href={openHref(p)} onOpen={open(p)} name={p.name} label={t("open", { name: p.name })} src={src} testId="home-pattern"
      facts={<>{onlyHere && <span className={s.warn}>{t("onlyHereChip")}</span>}<DesignLine p={p} lib={lib} /></>}
      actions={<DesignMenu {...props} />} />
  );
}
