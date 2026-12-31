"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { skeinMetres } from "@/core/calculator/skeins";
import type { ColorEntry } from "@/core/color/colorEntry";
import type { CustomColor } from "@/core/pattern/types";
import type { BeadNeed, ThreadNeed } from "@/core/projects/projects";
import { typedBeads, typedThreads } from "@/core/projects/typed";
import { AmountRow } from "../common/AmountRow";
import { ui } from "../common/widgets";
import { ColourPickDialog } from "./SubDialog";
import { projectStyles as shared } from "../common/projectStyles";
import { Button, Card, Choice, type IconName, Moving, Notice, Tabs, TextField } from "../kit";
import { NOTE } from "@/core/text/limits";
import { colourLabel } from "@/core/labels/colourLabel";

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
export function ColourRows<N extends Need>({ kind, items, own, onChange, named, card }: {
  kind: "floss" | "beads";
  items: N[];
  own: readonly CustomColor[];
  onChange: (next: N[]) => void;
  /** In New project: the units' choice is named, its controls are the dialog's size. */
  named?: boolean;
  /** A ground of its own, the units on its head's line (Change the colours). */
  card?: { title: string; icon: IconName };
}) {
  const t = useTranslations("projectsPage");
  const [unit, setUnit] = useState<Unit>("skeins");
  const [picking, setPicking] = useState<{ swap?: N } | null>(null);
  const [text, setText] = useState("");
  const [unknown, setUnknown] = useState<string[]>([]);
  const list = useRef<HTMLDivElement>(null);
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

  const units = (
    <Tabs size={named ? undefined : "sm"} label={t("amountsIn")} value={unit} onChange={setUnit}
      options={(["skeins", "metres"] as const).map((u) => ({ value: u, label: t(`amountUnit_${u}`), testId: `manual-unit-${u}` }))} />
  );

  const unitLine = floss && items.length > 0 && <><span className={ui.hint}>{t("amountsIn")}</span> {units}</>;
  const body = (
    <div className={shared.rows} data-testid={`manual-${kind}`}>
      {items.length > 0 && (
        <div>
          {floss && !card && (named ? <Choice group label={t("amountsIn")}>{units}</Choice> : <div className={shared.rowsUnit}>{units}</div>)}
          <div ref={list}>
            <Moving by={items.map((n) => n.ref).join()}>
            {items.map((n) => (
              <AmountRow key={n.ref} moveAs={n.ref} colour={{ ...colourLabel(n), round: !floss }}
                onColour={{ label: t("swapColour", { colour: `${n.brand} ${n.code}` }), press: () => setPicking({ swap: n }) }}
                field={{
                  min: 0, step: floss ? 0.5 : 10, value: shown(n) || "", placeholder: "—", unit: t(inSkeins ? "unitSkeins" : floss ? "unitM" : "unitBeads"),
                  label: t(inSkeins ? "skeinsOf" : floss ? "metresOf" : "beadsOf", { code: n.code }), ...{ "data-ref": n.ref },
                  onChange: (v) => put(n.ref, set(n, (Number(v) || 0) * (inSkeins ? skein(n) : 1))),
                }}
                onRemove={{ label: t("removeColour", { code: n.code }), press: () => onChange(items.filter((x) => x.ref !== n.ref)) }} />
            ))}
            </Moving>
          </div>
        </div>
      )}
      <div className={shared.rowsAdd}>
        <Button icon="plus" onClick={() => setPicking({})} testId={`add-${kind}`}>{t("addColour")}</Button>
        <TextField className={shared.typed} maxLength={NOTE} placeholder={t(floss ? (inSkeins ? "typedFlossSkeins" : "typedFloss") : "typedBeads")} aria-label={t("typeCodes")} value={text}
          onChange={setText} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTyped())} testId={`manual-${kind}-input`} />
        {text.trim() && <Button onClick={addTyped} testId={`typed-${kind}-add`}>{t("addColours")}</Button>}
      </div>
      {unknown.length > 0 && <Notice size="sm" alert>{t("unknownColours", { list: unknown.join(", ") })}</Notice>}

      {picking && (
        <ColourPickDialog own={own} kind={floss ? "thread" : "bead"} target={picking.swap}
          title={picking.swap ? t("subTitle", { colour: `${picking.swap.brand} ${picking.swap.code}` }) : t(floss ? "addFlossTitle" : "addBeadsTitle")}
          help={picking.swap ? "project#replace-colour" : floss ? "stash#amounts" : "stash#bead-amounts"}
          pickLabel={(e) => (e ? t(picking.swap ? "subUse" : "addNamed", { colour: `${e.brand} ${e.code}` }) : "")}
          onPick={picked} onClose={() => setPicking(null)} />
      )}
    </div>
  );
  return card ? <Card block icon={card.icon} title={card.title} actions={unitLine || undefined}>{body}</Card> : body;
}
