"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { skeinMetres } from "@/core/calculator/skeins";
import type { BeadNeed, ThreadNeed } from "@/core/projects/projects";
import { typedBeads, typedThreads } from "@/core/projects/typed";
import { cx, ui } from "../common/widgets";
import s from "./projects.module.css";

type Need = ThreadNeed | BeadNeed;
const amountOf = (n: Need) => ("metres" in n ? n.metres : n.beads);

/**
 * Floss or beads entered by hand (SPEC §15.71, §15.77): typed as a list ("310 2, 3865, anchor 403 1" — the amount
 * after the code: skeins or metres of floss, as chosen; beads), then each with its amount, or ✕. The amount is what's
 * needed, as typed: nothing is added on top. A colour without an amount is listed, nothing counted.
 */
export function ManualColours<N extends Need>({ kind, items, onChange }: { kind: "floss" | "beads"; items: N[]; onChange: (next: N[]) => void }) {
  const t = useTranslations("projectsPage");
  const [text, setText] = useState("");
  const [unknown, setUnknown] = useState<string[]>([]);
  const [unit, setUnit] = useState<"skeins" | "metres">("skeins");
  const inSkeins = kind === "floss" && unit === "skeins";
  const skein = (n: Need) => skeinMetres(n as ThreadNeed);
  /** The amount as shown (skeins or metres of floss; beads). */
  const shown = (n: Need) => (inSkeins ? Math.round((amountOf(n) / skein(n)) * 10) / 10 : amountOf(n));
  const add = () => {
    const r = (kind === "floss" ? typedThreads(text) : typedBeads(text)) as { found: N[]; unknown: string[] };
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
  const set = (n: N, v: number): N => ({ ...n, ...("metres" in n ? { metres: Math.max(0, Math.round(v * 10) / 10) } : { beads: Math.max(0, Math.round(v)) }) });
  const put = (i: number, n: N) => onChange(items.map((x, j) => (j === i ? n : x)));

  return (
    <div className={s.manual} data-testid={`manual-${kind}`}>
      {kind === "floss" && (
        <div className={s.sourceRow}>
          <span className={ui.hint}>{t("amountsIn")}</span>
          <div className={ui.seg} role="radiogroup" aria-label={t("amountsIn")}>
            {(["skeins", "metres"] as const).map((u) => (
              <button key={u} type="button" role="radio" aria-checked={unit === u} className={cx(unit === u && ui.on)} onClick={() => setUnit(u)} data-testid={`manual-unit-${u}`}>{t(`amountUnit_${u}`)}</button>
            ))}
          </div>
        </div>
      )}
      <div className={s.manualAdd}>
        <input className={ui.input} placeholder={t(kind === "floss" ? (inSkeins ? "typedFlossSkeins" : "typedFloss") : "typedBeads")} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} data-testid={`manual-${kind}-input`} />
        <button type="button" className={cx(ui.btn, ui.sm)} disabled={!text.trim()} onClick={add}>{t("addColours")}</button>
      </div>
      <p className={ui.hint}>{t("amountAsTyped")}</p>
      {unknown.length > 0 && <p className={ui.warn}>{t("unknownColours", { list: unknown.join(", ") })}</p>}
      {items.length > 0 && (
        <ul className={s.manualList}>
          {items.map((n, i) => (
            <li key={n.ref}>
              <span className={s.colour}>
                <span className={cx(s.dot, kind === "beads" && s.round)} style={{ backgroundColor: n.hex }} />
                <b>{n.brand} {n.code}</b>
                <small>{n.name}</small>
              </span>
              <span className={s.manualAmount}>
                <input className={cx(ui.input, s.extra)} type="number" min={0} step={inSkeins ? 1 : kind === "floss" ? 0.5 : 10} value={shown(n) || ""} placeholder="—" aria-label={t(inSkeins ? "skeinsOf" : kind === "floss" ? "metresOf" : "beadsOf", { code: n.code })}
                  onChange={(e) => put(i, set(n, (Number(e.target.value) || 0) * (inSkeins ? skein(n) : 1)))} />
                <span>{t(inSkeins ? "unitSkeins" : kind === "floss" ? "unitM" : "unitBeads")}</span>
                {"metres" in n && !inSkeins && <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => put(i, set(n, n.metres + skeinMetres(n)))}>{t("plusSkein")}</button>}
                <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={t("removeColour", { code: n.code })} title={t("removeColour", { code: n.code })}>✕</button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
