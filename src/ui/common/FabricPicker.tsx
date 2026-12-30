"use client";

import { useMemo, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { FABRIC_TYPES, fabricEntry, fabricName, type Fabric, type FabricType } from "@/core/fabrics/fabrics";
import { pickedCount } from "@/core/fabrics/pick";
import { useWindowed } from "../hooks/useWindowed";
import { PickList, Select, Swatch, Tabs, Waiting } from "../kit";
import { SearchField } from "./SearchField";
import { Async } from "./Async";
import { ui } from "./widgets";
import s from "./fabricPicker.module.css";

interface FabricPickerProps {
  items: readonly Fabric[];
  /** One's own couldn't be read: said, the makers' listed all the same. */
  failed: boolean;
  retry: () => void;
  makers: readonly string[];
  /** "": all of them. */
  maker: string;
  onMaker: (maker: string) => void;
  type: FabricType | "";
  onType: (type: FabricType | "") => void;
  query: string;
  onQuery: (query: string) => void;
  picked: Fabric | null;
  /** The fabric in use now: marked in the list until another is picked. */
  current?: string;
  onPicked: (f: Fabric) => void;
  /** Evenweave and linen: stitched over one thread or two. */
  over: 1 | 2;
  onOver: (over: 1 | 2) => void;
}

type ListProps = Pick<FabricPickerProps, "items" | "picked" | "current" | "onPicked">;

/** The rows: only those in view are drawn (every row is one height), so the list has no limit. */
function FabricList({ items, picked, current, onPicked }: ListProps) {
  const t = useTranslations("fabricsPage");
  const tt = useTranslations("threadsPage");
  const locale = useLocale();
  const list = useRef<HTMLDivElement>(null);
  const ids = useMemo(() => items.map((f) => f.id), [items]);
  const { from, to, padding } = useWindowed(list, ids, "fabrics");
  return (
    <PickList className={s.list} label={t("pickTitle")} testId="fabric-pick-list" list={{ ref: list, style: padding }} chosen={picked?.id ?? current} onPick={(id) => onPicked(items.find((f) => f.id === id)!)} none={tt("noMatch")}
      rows={items.slice(from, to).map((f) => ({
        id: f.id, code: fabricName(f, locale), sub: [t(`type_${f.type}`), f.own ? t("yours") : null].filter(Boolean).join(" · "),
        sample: <Swatch size="row" cloth hex={fabricEntry(f).hex} unknown={!f.look} />,
      }))} />
  );
}

/** A real fabric to choose (SPEC §15.69): filters, a list of rows, over one or two — the dialog's inside today. */
export function FabricPicker({ items, failed, retry, makers, maker, onMaker, type, onType, query, onQuery, picked, current, onPicked, over, onOver }: FabricPickerProps) {
  const t = useTranslations("fabricsPage");
  const tt = useTranslations("threadsPage");
  const tc = useTranslations("common");
  const aida = picked?.type === "aida";
  return (
    <>
      <div className={s.tools}>
        <SearchField label={tc("searchFor.fabrics")} title={t("search")} className={s.search} autoFocus value={query} onChange={onQuery} testId="fabric-pick-search" />
        <Select label={t("maker")} value={maker} onChange={onMaker}>
          <option value="">{t("allMakers")}</option>
          {makers.map((m) => <option key={m} value={m}>{m}</option>)}
        </Select>
        <Select label={t("type")} value={type} onChange={(v) => onType(v as FabricType | "")}>
          <option value="">{t("allTypes")}</option>
          {FABRIC_TYPES.map((x) => <option key={x} value={x}>{t(`type_${x}`)}</option>)}
        </Select>
      </div>
      <Async data={failed ? undefined : items} failed={failed} offline fallback={items} errorTitle={tt("unreachable")} onRetry={retry} waiting={<Waiting height={270} />}>
        {(shown) => <FabricList items={shown} picked={picked} current={current} onPicked={onPicked} />}
      </Async>
      {picked && !aida && (
        <div className={s.over}>
          <span>{t("stitchOver")}</span>
          <Tabs label={t("stitchOver")} value={over} onChange={onOver}
            options={([1, 2] as const).map((n) => ({ value: n, label: t(n === 1 ? "over1" : "over2", { ct: pickedCount(picked, n) }) }))} />
        </div>
      )}
      {picked && !picked.look && <p className={ui.hint}>{t("keepsColour")}</p>}
    </>
  );
}
