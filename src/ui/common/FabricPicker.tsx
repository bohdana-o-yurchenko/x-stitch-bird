"use client";

import { useTranslations } from "next-intl";
import { FABRIC_TYPES, fabricEntry, fabricName, type Fabric, type FabricType } from "@/core/fabrics/fabrics";
import { pickedCount } from "@/core/fabrics/pick";
import { ButtonGroup, GroupItem, SearchField, Select, Swatch } from "../kit";
import { cx, ui } from "./widgets";
import s from "./fabricPicker.module.css";

export interface FabricPickerProps {
  items: readonly Fabric[];
  makers: readonly string[];
  /** "": all of them. */
  maker: string;
  onMaker: (maker: string) => void;
  type: FabricType | "";
  onType: (type: FabricType | "") => void;
  query: string;
  onQuery: (query: string) => void;
  picked: Fabric | null;
  /** The fabric in use now: marked in the list. */
  current?: string;
  onPicked: (f: Fabric) => void;
  /** Evenweave and linen: stitched over one thread or two. */
  over: 1 | 2;
  onOver: (over: 1 | 2) => void;
}

/** A real fabric to choose (SPEC §15.69): filters, a list of rows, over one or two — the dialog's inside today. */
export function FabricPicker({ items, makers, maker, onMaker, type, onType, query, onQuery, picked, current, onPicked, over, onOver }: FabricPickerProps) {
  const t = useTranslations("fabricsPage");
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
      <ul className={s.list} role="listbox" aria-label={t("pickTitle")} data-testid="fabric-pick-list">
        {items.map((f) => (
          <li key={f.id}>
            <button type="button" role="option" aria-selected={picked?.id === f.id} className={cx(s.row, picked?.id === f.id && s.on, current === f.id && s.current)} onClick={() => onPicked(f)}>
              <Swatch size={28} hex={fabricEntry(f).hex} unknown={!f.look} />
              <span className={s.text}>
                <b>{fabricName(f)}</b>
                <small>{[t(`type_${f.type}`), f.own ? t("yours") : null].filter(Boolean).join(" · ")}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {picked && !aida && (
        <div className={s.over}>
          <span>{t("stitchOver")}</span>
          <ButtonGroup label={t("stitchOver")}>
            {([1, 2] as const).map((n) => (
              <GroupItem key={n} on={over === n} onClick={() => onOver(n)}>
                {t(n === 1 ? "over1" : "over2", { ct: pickedCount(picked, n) })}
              </GroupItem>
            ))}
          </ButtonGroup>
        </div>
      )}
      {picked && !picked.look && <p className={ui.hint}>{t("keepsColour")}</p>}
    </>
  );
}
