"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { closeness } from "@/core/catalog/colourInfo";
import { DMC_BY_CODE, dmcLabel } from "@/core/catalog/catalog";
import { colourNameIn, fabricEntry, type Fabric, type lookAlikes } from "@/core/fabrics/fabrics";
import { ui } from "../common/widgets";
import { ColourCell } from "../common/ColourCell";
import { MaterialGroup } from "../common/MaterialPanel";
import { Button, PickList, Swatch, type PickRow } from "../kit";
import { MATCH_LEVEL } from "../common/matchLevel";
import s from "./fabricPanel.module.css";

/* A fabric's own parts of its panel (`FabricCard` puts them in their places). */

/** What's folded under "more": the DMC it looks like, then this colour in other fabrics — exact, then similar. */
export function FabricMoreView({ f, alikes, onPick }: { f: Fabric; alikes: ReturnType<typeof lookAlikes>; onPick: (f: Fabric) => void }) {
  const t = useTranslations("fabricsPage");
  const tt = useTranslations("threadsPage");
  const locale = useLocale();
  if (!f.look) return null;
  const row = (x: Fabric, level: PickRow["level"], levelLabel: string): PickRow => {
    const name = x.colourName && x.colourName !== x.code ? ` ${colourNameIn(x, locale)}` : "";
    return { id: x.id, sample: <Swatch hex={fabricEntry(x).hex} unknown={!x.look} />, code: `${x.maker} ${x.line}`, sub: `${t("ct", { n: x.count })}, ${x.code}${name}`, level, levelLabel };
  };
  const pick = (id: string) => onPick([...alikes.exact, ...alikes.similar.map((x) => x.fabric)].find((x) => x.id === id)!);
  return (
    <>
      <MaterialGroup testId="fabric-look" title={<>{t("looksLike")}{"dmc" in f.look && f.look.dmc.length > 1 && `, ${t("blend")}`}</>}>
        {"hex" in f.look ? <p className={ui.hint}>{t("lookOwn", { hex: f.look.hex })}</p> : (
          <div className={s.looks}>
            {f.look.dmc.map((code) => <ColourCell key={code} hex={DMC_BY_CODE.get(code)?.hex ?? "transparent"} label={`DMC ${dmcLabel(code)}`} name={DMC_BY_CODE.get(code)?.name} />)}
          </div>
        )}
        {!f.own && !f.checked && <p className={ui.hint}>{t("notChecked")}</p>}
      </MaterialGroup>
      <MaterialGroup testId="fabric-same-colour" title={t("sameColour")}>
        {!alikes.exact.length && !alikes.similar.length && <p className={ui.hint}>{t("noSameColour")}</p>}
        {alikes.exact.length > 0 && <Matches label={t("exactMatch")} testId="fabric-exact" onPick={pick} rows={alikes.exact.map((x) => row(x, "chart", t("exactMatch")))} />}
        {alikes.similar.length > 0 && <Matches label={t("similarMatch")} testId="fabric-similar" onPick={pick} rows={alikes.similar.map(({ fabric: x, d }) => row(x, MATCH_LEVEL[closeness(d)], tt(`close_${closeness(d)}`)))} />}
      </MaterialGroup>
    </>
  );
}

/** How many matches show before "Show all". */
const FEW = 6;

/** The exact ones, or the similar ones: the first few, the rest on asking. */
function Matches({ label, rows, testId, onPick }: { label: string; rows: PickRow[]; testId: string; onPick: (id: string) => void }) {
  const t = useTranslations("fabricsPage");
  const [all, setAll] = useState(false);
  return (
    <div data-testid={testId}>
      <PickList look="match" testId="fabric-match" label={label} rows={all ? rows : rows.slice(0, FEW)} onPick={onPick} />
      {!all && rows.length > FEW && <Button size="sm" testId="fabric-match-all" onClick={() => setAll(true)}>{t("showAll", { n: rows.length })}</Button>}
    </div>
  );
}
