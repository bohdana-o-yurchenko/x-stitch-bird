"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { skeinMetres } from "@/core/calculator/skeins";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { CustomColor } from "@/core/pattern/types";
import type { BeadNeed, ThreadNeed } from "@/core/projects/projects";
import { typedBeads, typedThreads } from "@/core/projects/typed";
import { ColourCell } from "../common/ColourCell";
import { DeleteButton, cx, ui } from "../common/widgets";
import bt from "../common/buyTable.module.css";
import { ColourPickDialog } from "./SubDialog";
import s from "./projects.module.css";

type Need = ThreadNeed | BeadNeed;
type Unit = "skeins" | "metres";
const amountOf = (n: Need) => ("metres" in n ? n.metres : n.beads);

/** A catalogue colour (or one's own) as what a project needs of it. */
const needOf = (e: ColorEntry, kind: "floss" | "beads"): Need =>
  kind === "floss"
    ? { ref: e.id, brand: e.brand, code: e.code, name: e.name, hex: e.hex, metres: skeinMetres(e) }
    : { ref: e.id, brand: e.brand, code: e.code, name: e.name, hex: e.hex, beads: 0, ...(e.pack ? { pack: e.pack } : {}) };

/**
 * Floss or beads entered by hand (SPEC §15.71, §15.77), as every table of materials: each colour, what's needed of it
 * (typed right in the row — floss in skeins or metres), the bin. A click on a colour swaps it for another (the colour
 * picker, nearest first); *+ Add colour…* opens the picker; codes can also be typed in a row ("310 2, 3865 …"). The
 * amount is what's needed, as typed: nothing is added on top.
 */
export function ColourRows<N extends Need>({ kind, items, own, onChange }: { kind: "floss" | "beads"; items: N[]; own: readonly CustomColor[]; onChange: (next: N[]) => void }) {
  const t = useTranslations("projectsPage");
  const [unit, setUnit] = useState<Unit>("skeins");
  const [picking, setPicking] = useState<{ swap?: N } | null>(null);
  const [text, setText] = useState("");
  const [unknown, setUnknown] = useState<string[]>([]);
  const list = useRef<HTMLTableSectionElement>(null);
  const floss = kind === "floss", inSkeins = floss && unit === "skeins";
  const skein = (n: Need) => skeinMetres(n as ThreadNeed);
  const shown = (n: Need) => (inSkeins ? Math.round((amountOf(n) / skein(n)) * 100) / 100 : amountOf(n));
  const set = (n: N, v: number): N => ({ ...n, ...("metres" in n ? { metres: Math.max(0, Math.round(v * 10) / 10) } : { beads: Math.max(0, Math.round(v)) }) });
  const put = (ref: string, n: N) => onChange(items.map((x) => (x.ref === ref ? n : x)));
  /** The amount's field of a row, to type in at once (a colour just added). */
  const focus = (ref: string) => requestAnimationFrame(() => list.current?.querySelector<HTMLInputElement>(`[data-ref="${CSS.escape(ref)}"]`)?.select());

  const picked = (e: ColorEntry) => {
    const swap = picking?.swap;
    if (items.some((x) => x.ref === e.id && x.ref !== swap?.ref)) return focus(e.id);
    // swapped: the new colour, the same amount (floss as long, beads as many)
    if (swap) onChange(items.map((x) => (x.ref === swap.ref ? ({ ...needOf(e, kind), ...("metres" in x ? { metres: x.metres } : { beads: x.beads }) } as N) : x)));
    else onChange([...items, needOf(e, kind) as N]);
    focus(e.id);
  };
  const addTyped = () => {
    const r = (floss ? typedThreads(text) : typedBeads(text)) as { found: N[]; unknown: string[] };
    if (inSkeins) r.found = r.found.map((f) => set(f, amountOf(f) * skein(f)));
    const next = [...items];
    for (const f of r.found) {
      const at = next.findIndex((x) => x.ref === f.ref);
      if (at < 0) next.push(f);
      else if (amountOf(f)) next[at] = set(next[at]!, amountOf(next[at]!) + amountOf(f));
    }
    onChange(next);
    setUnknown(r.unknown);
    setText(r.unknown.join(", "));
  };

  return (
    <div className={s.rows} data-testid={`manual-${kind}`}>
      {items.length > 0 && (
        <table className={cx(bt.table, s.cardTable, s.rowsTable)}>
          <thead>
            <tr>
              <th>{t("colour")}</th>
              <th>
                {floss ? (
                  <span className={cx(ui.seg, s.unitSeg)} role="radiogroup" aria-label={t("amountsIn")}>
                    {(["skeins", "metres"] as const).map((u) => (
                      <button key={u} type="button" role="radio" aria-checked={unit === u} className={cx(unit === u && ui.on)} onClick={() => setUnit(u)} data-testid={`manual-unit-${u}`}>{t(`amountUnit_${u}`)}</button>
                    ))}
                  </span>
                ) : t("needs")}
              </th>
              <th />
            </tr>
          </thead>
          <tbody ref={list}>
            {items.map((n) => (
              <tr key={n.ref}>
                <td>
                  <button type="button" className={s.swapColour} onClick={() => setPicking({ swap: n })} title={t("swapColour", { colour: `${n.brand} ${n.code}` })}>
                    <ColourCell hex={n.hex} label={`${n.brand} ${n.code}`} name={n.name !== n.code ? n.name : undefined} round={!floss} />
                  </button>
                </td>
                <td>
                  <span className={s.rowAmount}>
                    <input className={cx(ui.input, s.amountInput)} type="number" min={0} step={inSkeins ? 0.5 : floss ? 0.5 : 10} value={shown(n) || ""} placeholder="—" data-ref={n.ref}
                      aria-label={t(inSkeins ? "skeinsOf" : floss ? "metresOf" : "beadsOf", { code: n.code })}
                      onChange={(e) => put(n.ref, set(n, (Number(e.target.value) || 0) * (inSkeins ? skein(n) : 1)))} />
                    <span className={ui.hint}>{t(inSkeins ? "unitSkeins" : floss ? "unitM" : "unitBeads")}</span>
                  </span>
                </td>
                <td className={s.rowBin}>
                  <DeleteButton label={t("removeColour", { code: n.code })} size={15} onClick={() => onChange(items.filter((x) => x.ref !== n.ref))} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className={s.rowsAdd}>
        <button type="button" className={cx(ui.btn, ui.sm)} onClick={() => setPicking({})} data-testid={`add-${kind}`}>{t("addColour")}</button>
        <input className={cx(ui.input, s.typed)} placeholder={t(floss ? (inSkeins ? "typedFlossSkeins" : "typedFloss") : "typedBeads")} aria-label={t("typeCodes")} value={text}
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTyped())} data-testid={`manual-${kind}-input`} />
        {text.trim() && <button type="button" className={cx(ui.btn, ui.sm)} onClick={addTyped}>{t("addColours")}</button>}
      </div>
      {unknown.length > 0 && <p className={ui.warn}>{t("unknownColours", { list: unknown.join(", ") })}</p>}

      {picking && (
        <ColourPickDialog own={own} kind={floss ? "thread" : "bead"} target={picking.swap}
          title={picking.swap ? t("subTitle", { colour: `${picking.swap.brand} ${picking.swap.code}` }) : t(floss ? "addFlossTitle" : "addBeadsTitle")}
          pickLabel={(e) => (e ? t(picking.swap ? "subPickNamed" : "addNamed", { colour: `${e.brand} ${e.code}` }) : "")}
          onPick={picked} onClose={() => setPicking(null)} />
      )}
    </div>
  );
}
