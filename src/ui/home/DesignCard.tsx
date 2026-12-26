"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, Link } from "@/i18n/navigation";
import { ListRow } from "../common/ListRow";
import { frame } from "../common/pageFrame";
import { Tile, TopCard, usePreview } from "../common/Tiles";
import { buttonClass, formatAgo, formatNumber } from "../kit";
import { DesignMenu } from "./DesignMenu";
import { useDesignDetails } from "./useDesignDetails";
import { openHref, useOpenDesign, type DesignMenuProps } from "./useDesignMenu";
import s from "./home.module.css";

/** "2 hours ago", in the page's language. */
function useAgo(time: number): string {
  const locale = useLocale();
  // "now" as the page was opened: a time shown doesn't change under the reader
  const [now] = useState(Date.now);
  return formatAgo(time, now, locale);
}

/** What a design is, in one line (SPEC §15.83): its designer, size, colours and crosses, when it was changed. */
function DesignLine({ p, lib }: { p: PatternSummary; lib: Library }) {
  const t = useTranslations("home");
  const locale = useLocale();
  const d = useDesignDetails(lib, p);
  const ago = useAgo(p.updatedAt);
  const n = (v: number) => formatNumber(v, locale);
  return <span className={s.lineFact} data-testid="home-facts">{[p.designer, t("size", { w: p.w, h: p.h }), d && t("factColours", { colours: d.colours, stitches: n(d.stitches) }), t("factEdited", { when: ago })].filter(Boolean).join(" · ")}</span>;
}

/** Where a design opens: the one open in the editor last is there still, any other is loaded into it. */
function useWay({ p, lib, isCurrent }: DesignMenuProps) {
  const open = useOpenDesign(lib);
  return isCurrent ? { href: EDITOR } : { href: openHref(p), onOpen: open(p) };
}

/** On top of the page, to go on with: the same card as Projects' in focus (SPEC §15.83). `picture`: of the open one, as it is now. */
export function DesignOnTop({ picture, ...props }: DesignMenuProps & { picture?: string | null }) {
  const { p, lib, isCurrent } = props;
  const t = useTranslations("home");
  const saved = usePreview(lib, isCurrent ? null : p);
  const way = useWay(props);
  return (
    <TopCard {...way} src={isCurrent ? (picture ?? null) : saved} title={p.name} label={t("continueTo", { name: p.name })} sub={t("continue")} testId="home-continue"
      foot={<>
        <Link href={way.href} onClick={way.onOpen} className={buttonClass({ variant: "primary" })}>{t("continueButton")}</Link>
        <span className={frame.spacer} />
        <DesignMenu {...props} />
      </>}>
      <DesignLine p={p} lib={lib} />
    </TopCard>
  );
}

/** Gallery: the picture, the name, when it was changed. */
export function DesignCard(props: DesignMenuProps) {
  const { p, lib, onlyHere } = props;
  const t = useTranslations("home");
  const src = usePreview(lib, p);
  const ago = useAgo(p.updatedAt);
  return (
    <Tile {...useWay(props)} src={src} overlay={t("size", { w: p.w, h: p.h })} title={p.name} label={t("open", { name: p.name })} testId="home-pattern"
      sub={onlyHere ? <span className={s.warn}>{t("onlyHereChip")}</span> : ago}
      menu={<DesignMenu {...props} />} />
  );
}

/** List (SPEC §15.37, §15.83): a row as Projects' — the picture, the name, one line of what it is; ⋯. All of it opens it. */
export function DesignRow(props: DesignMenuProps) {
  const { p, lib, onlyHere } = props;
  const t = useTranslations("home");
  const src = usePreview(lib, p);
  return (
    <ListRow {...useWay(props)} name={p.name} label={t("open", { name: p.name })} src={src} testId="home-pattern"
      facts={<>{onlyHere && <span className={s.warn}>{t("onlyHereChip")}</span>}<DesignLine p={p} lib={lib} /></>}
      actions={<DesignMenu {...props} />} />
  );
}
