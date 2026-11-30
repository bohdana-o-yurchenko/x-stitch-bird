"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { BUILT_IN_BEAD_BRANDS, BUILT_IN_THREAD_BRANDS, ORGANIZER, materialsOf, usedBeadBrands, usedThreadBrands, usesBeads, type Materials } from "@/core/pattern/brands";
import type { PatternUses } from "@/core/presets/presets";
import { hasSpecials, usedSpecials } from "@/core/specials/specials";
import type { BaseId, CustomColor, Pattern } from "@/core/pattern/types";
import { BASES } from "@/core/calculator/fabric";
import { cx, ui } from "../common/widgets";
import { useBrandLabel } from "./brandLabel";
import { BaseSwitch, CountSelect } from "./FabricPick";
import side from "../side/side.module.css";
import s from "./threads.module.css";

/*
 * What a pattern uses (SPEC §15.63): its kinds of stitches and its materials — the base and count it's stitched on
 * among them (SPEC §15.67) — one model for the New dialog and the side panel. Cross stitch and backstitch are always there; French knots, partial stitches, beads and special stitches
 * each switch on what they add (a key tab, the toolbar's partial tool). Floss and beads are one brand each, picked from
 * a list — or several brands, or a numbered organizer. Nothing else turns a feature on or off.
 */

/** What can't be turned off or changed: the pattern already has it. */
export interface UsesLocks {
  back: boolean;
  knots: boolean;
  partials: boolean;
  beads: boolean;
  specials: boolean;
  threads: ReadonlySet<string>;
  beadBrands: ReadonlySet<string>;
}

export const NO_LOCKS: UsesLocks = { back: false, knots: false, partials: false, beads: false, specials: false, threads: new Set(), beadBrands: new Set() };

/** What a pattern uses now. */
export const usesOf = (p: Pattern): PatternUses => ({
  back: !p.noBack, knots: !p.noKnots, partials: !p.noPartials, specials: hasSpecials(p), materials: materialsOf(p),
  fabric: { base: p.base ?? "fabric", count: p.count, colour: p.fabric },
});

/** What a pattern has, so can't turn off: knots, partial stitches, beads, special stitches, brands its key uses. */
export const locksOf = (p: Pattern): UsesLocks => ({
  back: p.layers.segments.some((l) => p.key[l.k]?.t === "back"),
  knots: p.layers.knots.some((o) => p.key[o.k]?.t === "knot"),
  partials: [...p.layers.partials.values()].some((l) => l.length > 0),
  beads: usesBeads(p),
  specials: usedSpecials(p).size > 0,
  threads: usedThreadBrands(p),
  beadBrands: usedBeadBrands(p),
});

/** Brands to offer: the built-in ones, then your own (the pattern's and, signed in, your inventory's). */
export function brandChoices(p: Pick<Pattern, "customs">, inventory: readonly CustomColor[] | null) {
  const own = (kind: "thread" | "bead") => [...Object.values(p.customs), ...(inventory ?? [])].filter((c) => c.kind === kind && c.brand !== ORGANIZER).map((c) => c.brand);
  return {
    threads: [...new Set([...BUILT_IN_THREAD_BRANDS, ...own("thread")])],
    beads: [...new Set([...BUILT_IN_BEAD_BRANDS, ...own("bead")])],
  };
}

/**
 * The form: MATERIALS (floss, beads — how they come, then which brands) and STITCHES (cross stitch always; each other
 * kind a switch saying what it adds). What the pattern already has is locked on, its hint saying why. Two densities:
 * the New dialog's, airy — a framed Materials, a list of kinds each with its line; the side panel's (`compact`), as
 * flat as its other sections — headings and dividers, plain switches, what a kind adds in its hint.
 */
export function PatternUsesForm({ value, onChange, locks = NO_LOCKS, threadChoices, beadChoices, compact = false, children }: {
  value: PatternUses;
  onChange: (v: PatternUses) => void;
  locks?: UsesLocks;
  threadChoices: readonly string[];
  beadChoices: readonly string[];
  compact?: boolean;
  /** More, at the end (the side panel's Save as preset). */
  children?: React.ReactNode;
}) {
  const t = useTranslations("patternUses");
  const m = value.materials, beads = !m.noBeads;
  const set = (patch: Partial<PatternUses>) => onChange({ ...value, ...patch });
  const setM = (patch: Partial<Materials>) => onChange({ ...value, materials: { ...m, ...patch } });
  const kind = (id: "back" | "knots" | "partials" | "specials", on: boolean, locked: boolean, toggle: (on: boolean) => void) => (
    <li className={cx(s.useTile, on && s.useOn)} data-testid={`uses-${id}`}>
      <label className={s.useTileTop} title={locked && on ? t(`${id}Used`) : undefined}>
        <b>{t(`${id}`)}</b>
        <span className={s.switch}>
          <input type="checkbox" role="switch" checked={on} disabled={locked && on} aria-label={t(id)} onChange={(e) => toggle(e.target.checked)} />
        </span>
      </label>
      <small>{t(`${id}Short`)}</small>
    </li>
  );
  const f = value.fabric;
  const setF = (patch: Partial<PatternUses["fabric"]>) => onChange({ ...value, fabric: { ...f, ...patch } });
  const materials = (
    <>
      <div className={cx(s.pick, compact && s.pickCompact)} data-testid="uses-fabric">
        <div className={cx(s.pickRow, s.fabricRow)}>
          <span className={s.pickLabel}>{t("base")}</span>
          <BaseSwitch className={s.modes} value={f.base} onChange={(base) => setF({ base, count: f.base === base ? f.count : countsForBase(base, f.count) })} />
          <span className={s.fabricCount}>
            <CountSelect base={f.base} value={f.count} onChange={(count) => setF({ count })} />
            <input type="color" className={s.fabricColour} aria-label={t("fabricColour")} title={t("fabricColour")} value={f.colour} onChange={(e) => setF({ colour: e.target.value })} />
          </span>
        </div>
      </div>
      <MaterialPick kind="threads" compact={compact} brands={m.brands} choices={threadChoices} defaults={BUILT_IN_THREAD_BRANDS} locked={locks.threads}
        onChange={(brands, only) => setM({ brands, onlyBrand: only })} />
      <MaterialPick kind="beads" compact={compact} brands={m.beadBrands} choices={beadChoices} defaults={BUILT_IN_BEAD_BRANDS} locked={locks.beadBrands}
        none={!beads} noneLocked={locks.beads} onNone={(noBeads) => setM({ noBeads })}
        onChange={(beadBrands, only) => setM({ beadBrands, onlyBeadBrand: only, noBeads: false })} />
    </>
  );
  // the side panel: like its other sections (Fabric) — a plain switch each, what it adds in its hint
  if (compact) {
    const toggle = (id: "back" | "knots" | "partials" | "specials", on: boolean, locked: boolean, change: (on: boolean) => void) => (
      <label className={side.switch} data-testid={`uses-${id}`} title={locked && on ? t(`${id}Used`) : t(`${id}Adds`)}>
        <input type="checkbox" role="switch" checked={on} disabled={locked && on} aria-label={t(id)} onChange={(e) => change(e.target.checked)} />
        {t(id)}
      </label>
    );
    return (
      <div data-testid="pattern-uses">
        <section className={side.group}>
          <h4 className={side.groupTitle}>{t("materials")}</h4>
          {materials}
        </section>
        <section className={side.group}>
          <h4 className={side.groupTitle}>{t("stitches")}</h4>
          {toggle("back", value.back, locks.back, (back) => set({ back }))}
          {toggle("knots", value.knots, locks.knots, (knots) => set({ knots }))}
          {toggle("partials", value.partials, locks.partials, (partials) => set({ partials }))}
          {toggle("specials", value.specials, locks.specials, (specials) => set({ specials }))}
        </section>
        {children && <section className={side.group}>{children}</section>}
      </div>
    );
  }
  return (
    <div className={s.uses} data-testid="pattern-uses">
      {/* materials first, framed: the heart of a pattern */}
      <section className={cx(s.useGroup, s.materialsBox)}>
        <h4 className={s.matTitle}>{t("materials")}</h4>
        {materials}
      </section>
      <section className={s.useGroup}>
        <h4 className={s.matTitle}>{t("stitches")} <span className={s.always}>· {t("crossAlways")}</span></h4>
        <ul className={s.useGrid}>
          {kind("back", value.back, locks.back, (back) => set({ back }))}
          {kind("knots", value.knots, locks.knots, (knots) => set({ knots }))}
          {kind("partials", value.partials, locks.partials, (partials) => set({ partials }))}
          {kind("specials", value.specials, locks.specials, (specials) => set({ specials }))}
        </ul>
      </section>
    </div>
  );
}

/** Another base: the count stays when the base offers it among its own (any count on fabric), else 14. */
const countsForBase = (base: BaseId, count: number): number => (base === "fabric" || BASES[base].counts.includes(count) ? count : 14);

type Mode = "none" | "one" | "several" | "organizer";

/**
 * Floss (or beads): first how they come — **One brand** (the usual), **Several brands**, a **Numbered organizer**;
 * for beads also **No beads** — as one row of buttons; then, for a brand or brands, the brands as chips: one picked,
 * or several ticked, and **＋ Your own** to name one. Brands the key uses stay; modes they rule out are greyed.
 */
function MaterialPick({ kind, compact, brands, choices, defaults, locked, none, noneLocked, onNone, onChange }: {
  kind: "threads" | "beads";
  compact?: boolean;
  brands: string[];
  choices: readonly string[];
  defaults: readonly string[];
  locked: ReadonlySet<string>;
  /** Beads only: there are none. */
  none?: boolean;
  noneLocked?: boolean;
  onNone?: (none: boolean) => void;
  onChange: (brands: string[], only: boolean) => void;
}) {
  const t = useTranslations("patternUses");
  const label = useBrandLabel();
  const organizer = brands.includes(ORGANIZER);
  const [severalPicked, setSeveral] = useState(brands.length > 1);
  const [naming, setNaming] = useState(false);
  const usedBrands = [...locked].filter((b) => b !== ORGANIZER);
  const all = [...new Set([...choices, ...brands])].filter((b) => b !== ORGANIZER);
  const mode: Mode = none ? "none" : organizer ? "organizer" : severalPicked || brands.length > 1 ? "several" : "one";
  const real = brands.filter((b) => b !== ORGANIZER);
  const modes: Mode[] = onNone ? ["none", "one", "several", "organizer"] : ["one", "several", "organizer"];
  const off = (x: Mode) =>
    (x === "none" && !!noneLocked) || (x === "organizer" && usedBrands.length > 0) || ((x === "one" || x === "several") && locked.has(ORGANIZER)) || (x === "one" && usedBrands.length > 1);
  const setMode = (x: Mode) => {
    if (x === mode || off(x)) return;
    setNaming(false);
    if (x === "none") return onNone?.(true);
    setSeveral(x === "several");
    if (x === "organizer") return onChange([ORGANIZER], true);
    // a brand or brands: what was chosen (the key's first), else the usual
    const keep = real.length ? real : usedBrands.length ? usedBrands : [defaults[0]!];
    if (x === "one") onChange([usedBrands[0] ?? keep[0]!], true);
    else onChange(keep, false);
  };
  const chip = (b: string) => {
    if (mode === "one") return onChange([b], true);
    const on = brands.includes(b);
    const next = on ? brands.filter((x) => x !== b) : [...brands, b];
    if (next.length) onChange(next, false);
  };
  const add = (name: string) => {
    const b = name.trim();
    setNaming(false);
    if (!b || b.toLowerCase() === ORGANIZER.toLowerCase()) return;
    if (mode === "several") onChange([...new Set([...brands, b])], false);
    else onChange([b], true);
  };
  const title = t(kind === "threads" ? "floss" : "beadBrand");
  return (
    <div className={cx(s.pick, compact && s.pickCompact)} data-testid={`uses-${kind}`}>
      <div className={s.pickRow}>
        <span className={s.pickLabel}>{title}</span>
        <div className={cx(ui.seg, s.modes)} role="radiogroup" aria-label={title} data-testid={`uses-${kind}-mode`}>
          {modes.map((x) => (
            <button key={x} type="button" role="radio" aria-checked={mode === x} className={cx(mode === x && ui.on)} data-mode={x} disabled={off(x)}
              title={off(x) ? t(x === "none" ? "beadsUsed" : "modeLocked") : undefined} onClick={() => setMode(x)}>
              {t(`mode_${x}`)}
            </button>
          ))}
        </div>
      </div>
      <div className={s.pickBody} data-pick-body>
        {(mode === "one" || mode === "several") && (
          <div className={s.chips} role="group" aria-label={title} data-testid={`materials-${kind}`}>
            {all.map((b) => {
              const on = brands.includes(b);
              const fixed = mode === "several" ? locked.has(b) || (on && brands.length === 1) : !on && usedBrands.length > 0;
              return (
                <button key={b} type="button" aria-pressed={on} className={cx(s.chip, on && s.chipOn)} disabled={fixed}
                  title={locked.has(b) ? t("brandUsed", { brand: label(b) }) : undefined} onClick={() => chip(b)}>
                  {mode === "several" && on && <span className={s.tick} aria-hidden>✓</span>}
                  {label(b)}
                </button>
              );
            })}
            {naming ? (
              <input className={cx(ui.input, s.chipNew)} autoFocus placeholder={t("brandName")} aria-label={t("brandName")}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    add(e.currentTarget.value);
                  } else if (e.key === "Escape") {
                    e.stopPropagation();
                    setNaming(false);
                  }
                }}
                onBlur={(e) => add(e.currentTarget.value)} />
            ) : (
              <button type="button" className={cx(s.chip, s.chipAdd)} onClick={() => setNaming(true)}>{t("newBrand")}</button>
            )}
          </div>
        )}
        {mode === "organizer" && <p className={cx(ui.hint, s.pickHint)}>{t(kind === "threads" ? "organizerThreads" : "organizerBeads")}</p>}
        {mode === "none" && <p className={cx(ui.hint, s.pickHint)}>{t("noBeadsHint")}</p>}
      </div>
    </div>
  );
}
