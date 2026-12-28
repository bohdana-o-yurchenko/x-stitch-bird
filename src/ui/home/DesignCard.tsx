"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { EDITOR, Link } from "@/i18n/navigation";
import { boldNumbers } from "../common/Facts";
import { ListRow } from "../common/ListRow";
import { ProjectLine } from "../common/ProjectLine";
import { Tile, TopCard, usePreview } from "../common/Tiles";
import { buttonClass, formatAgo } from "../kit";
import { DesignMenu } from "./DesignMenu";
import { useDesignDetails } from "./useDesignDetails";
import { openHref, useOpenDesign, type DesignMenuProps } from "./useDesignMenu";

/** "2 hours ago", in the page's language. */
function useAgo(time: number): string {
  const locale = useLocale();
  // "now" as the page was opened: a time shown doesn't change under the reader
  const [now] = useState(Date.now);
  return formatAgo(time, now, locale);
}

/** What a design is: its size, colours and crosses (once they are counted), when it was changed. */
function useDesignFacts(lib: Library, p: PatternSummary) {
  const t = useTranslations("home");
  const d = useDesignDetails(lib, p);
  return { size: t("size", { w: p.w, h: p.h }), colours: d && t("factColours", { n: d.colours }), crosses: d && t("factCrosses", { n: d.stitches }), changed: t("factEdited", { when: useAgo(p.updatedAt) }) };
}

/** Where a design opens: the one open in the editor last is there still, any other is loaded into it. */
function useWay({ p, lib, isCurrent }: DesignMenuProps) {
  const open = useOpenDesign(lib);
  return isCurrent ? { href: EDITOR } : { href: openHref(p), onOpen: open(p) };
}

/** On top of the page, to go on with: the same card as Projects' in focus (SPEC §15.83). `picture`: of the open one, as it is now; the `first` one's button is the filled one. */
export function DesignOnTop({ picture, first, ...props }: DesignMenuProps & { picture?: string | null; first?: boolean }) {
  const { p, lib, isCurrent } = props;
  const t = useTranslations("home");
  const saved = usePreview(lib, isCurrent ? null : p);
  const way = useWay(props), f = useDesignFacts(lib, p), ago = useAgo(p.updatedAt);
  return (
    <TopCard {...way} src={isCurrent ? (picture ?? null) : saved} title={p.name} label={t("continueTo", { name: p.name })} testId="home-continue"
      facts={[f.size, f.colours ?? "\u00a0", t("editedCard", { when: ago })]}
      action={<Link href={way.href} onClick={way.onOpen} className={buttonClass({ variant: first ? "primary" : "soft" })}>{t("continueButton")}</Link>}
      menu={<DesignMenu {...props} />} />
  );
}

/** Gallery: the picture, the name, its size and when it was changed. */
export function DesignCard(props: DesignMenuProps) {
  const { p, lib, onlyHere } = props;
  const t = useTranslations("home");
  const src = usePreview(lib, p);
  const ago = useAgo(p.updatedAt);
  return (
    <Tile {...useWay(props)} src={src} title={p.name} label={t("open", { name: p.name })} testId="home-pattern"
      sub={<ProjectLine need={onlyHere ? t("onlyHereChip") : null} rest={[t("sizeShort", { w: p.w, h: p.h }), ago]} />}
      menu={<DesignMenu {...props} />} />
  );
}

/** List (SPEC §15.37, §15.83): a row as Projects' — the picture, the name, what it is, in columns when there is room; ⋯. All of it opens it. */
export function DesignRow(props: DesignMenuProps) {
  const { p, lib, onlyHere } = props;
  const t = useTranslations("home");
  const src = usePreview(lib, p), f = useDesignFacts(lib, p), here = onlyHere ? t("onlyHereChip") : null;
  return (
    <ListRow {...useWay(props)} name={p.name} label={t("open", { name: p.name })} src={src} testId="home-pattern"
      line={<ProjectLine need={here} rest={[p.designer, f.size, f.colours, f.crosses, f.changed]} testId="home-facts" />}
      who={here || p.designer ? <ProjectLine need={here} rest={[p.designer]} /> : undefined}
      cells={[{ of: "size", value: boldNumbers(f.size) }, { of: "colours", value: f.colours && boldNumbers(f.colours) }, { of: "crosses", value: f.crosses && boldNumbers(f.crosses) }, { of: "changed", value: f.changed }]}
      actions={<DesignMenu {...props} />} />
  );
}
