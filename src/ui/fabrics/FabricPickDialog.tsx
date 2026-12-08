"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { articleName, FABRIC_MAKERS, FABRIC_TYPES, FABRICS, fabricEntry, fabricName, lookHex, type Fabric, type FabricType } from "@/core/fabrics/fabrics";
import { matchesQuery } from "@/core/catalog/catalog";
import { ownFabrics } from "@/editor/fabrics";
import { Modal, cx, ui } from "../common/widgets";
import { UNKNOWN_SWATCH } from "../threads/ThreadList";
import s from "./fabricPick.module.css";
import { ButtonGroup, GroupItem, SearchField, Select } from "../kit";

/** What picking a fabric sets in the pattern: its count (over 1 or over 2) and, when known, its colour. */
export interface PickedFabric {
  fabric: Fabric;
  count: number;
  hex: string | null;
}

/**
 * Pick the real fabric a pattern is meant for (SPEC §15.69): the makers' fabrics and your own, searched, by maker and
 * type; on evenweave and linen, over one thread or two. Fabrics of the pattern's count come first.
 */
export function FabricPickDialog({ count, current, onPick, onClose }: { count: number; current?: string; onPick: (p: PickedFabric) => void; onClose: () => void }) {
  const t = useTranslations("fabricsPage");
  const tc = useTranslations("common");
  const [own, setOwn] = useState<Fabric[]>([]);
  const [query, setQuery] = useState("");
  const [maker, setMaker] = useState<string>("");
  const [type, setType] = useState<FabricType | "">("");
  const [picked, setPicked] = useState<Fabric | null>(null);
  const [over, setOver] = useState<1 | 2>(2);
  useEffect(() => {
    void ownFabrics.list().then((list) => list && setOwn(list));
  }, []);
  const all = useMemo(() => [...FABRICS, ...own], [own]);
  const fits = (f: Fabric) => f.count === count || f.count === count * 2;
  const shown = all
    .filter((f) => (!maker || f.maker === maker) && (!type || f.type === type) && (!query.trim() || matchesQuery(fabricEntry(f), query) || articleName(f).toLowerCase().includes(query.trim().toLowerCase())))
    .sort((a, b) => Number(fits(b)) - Number(fits(a)));
  const aida = picked?.type === "aida";
  const pick = () => {
    if (!picked) return false;
    onPick({ fabric: picked, count: aida ? picked.count : picked.count / over, hex: lookHex(picked.look) });
  };

  return (
    <Modal title={t("pickTitle")} wide onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("use"), primary: true, disabled: !picked, onClick: pick }]}>
      <div className={s.tools}>
        <SearchField label={tc("searchFor.fabrics")} title={t("search")} className={s.search} autoFocus value={query} onChange={(v) => setQuery(v)} testId="fabric-pick-search" />
        <Select label={t("maker")} value={maker} onChange={(v) => setMaker(v)}>
          <option value="">{t("allMakers")}</option>
          {[...new Set([...FABRIC_MAKERS, ...own.map((f) => f.maker)])].map((m) => <option key={m} value={m}>{m}</option>)}
        </Select>
        <Select label={t("type")} value={type} onChange={(v) => setType(v as FabricType | "")}>
          <option value="">{t("allTypes")}</option>
          {FABRIC_TYPES.map((x) => <option key={x} value={x}>{t(`type_${x}`)}</option>)}
        </Select>
      </div>
      <ul className={s.list} role="listbox" aria-label={t("pickTitle")} data-testid="fabric-pick-list">
        {shown.slice(0, 300).map((f) => {
          const e = fabricEntry(f);
          return (
            <li key={f.id}>
              <button type="button" role="option" aria-selected={picked?.id === f.id} className={cx(s.row, picked?.id === f.id && s.on, current === f.id && s.current)} onClick={() => setPicked(f)}>
                <span className={cx(s.swatch, !f.look && UNKNOWN_SWATCH)} style={{ backgroundColor: e.hex }} />
                <span className={s.text}>
                  <b>{fabricName(f)}</b>
                  <small>{[t(`type_${f.type}`), f.own ? t("yours") : null].filter(Boolean).join(" · ")}</small>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {picked && !aida && (
        <div className={s.over}>
          <span>{t("stitchOver")}</span>
          <ButtonGroup  label={t("stitchOver")}>
            {([1, 2] as const).map((n) => (
              <GroupItem key={n} on={over === n} onClick={() => setOver(n)}>
                {t(n === 1 ? "over1" : "over2", { ct: picked.count / n })}
              </GroupItem>
            ))}
          </ButtonGroup>
        </div>
      )}
      {picked && !picked.look && <p className={ui.hint}>{t("keepsColour")}</p>}
    </Modal>
  );
}
