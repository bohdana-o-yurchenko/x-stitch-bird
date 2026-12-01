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
 * A kit's floss or beads entered by hand (SPEC §15.71): typed as a list ("310 2,5, 3865, anchor 403 1" — the amount
 * after the code: metres of floss, beads), then each with its amount — floss *+ skein* adds the brand's skein (8 m) —
 * or ✕. A colour without an amount is listed, nothing counted.
 */
export function ManualColours<N extends Need>({ kind, items, onChange }: { kind: "floss" | "beads"; items: N[]; onChange: (next: N[]) => void }) {
  const t = useTranslations("projectsPage");
  const [text, setText] = useState("");
  const [unknown, setUnknown] = useState<string[]>([]);
  const add = () => {
    const r = (kind === "floss" ? typedThreads(text) : typedBeads(text)) as { found: N[]; unknown: string[] };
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
      <div className={s.manualAdd}>
        <input className={ui.input} placeholder={t(kind === "floss" ? "typedFloss" : "typedBeads")} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} data-testid={`manual-${kind}-input`} />
        <button type="button" className={cx(ui.btn, ui.sm)} disabled={!text.trim()} onClick={add}>{t("addColours")}</button>
      </div>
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
                <input className={cx(ui.input, s.extra)} type="number" min={0} step={kind === "floss" ? 0.5 : 10} value={amountOf(n) || ""} placeholder="—" aria-label={t(kind === "floss" ? "metresOf" : "beadsOf", { code: n.code })}
                  onChange={(e) => put(i, set(n, Number(e.target.value) || 0))} />
                <span>{t(kind === "floss" ? "unitM" : "unitBeads")}</span>
                {"metres" in n && <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => put(i, set(n, n.metres + skeinMetres(n)))}>{t("plusSkein")}</button>}
                <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={t("removeColour", { code: n.code })} title={t("removeColour", { code: n.code })}>✕</button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
