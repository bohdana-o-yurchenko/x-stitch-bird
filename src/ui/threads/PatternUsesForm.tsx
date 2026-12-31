"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { BUILT_IN_BEAD_BRANDS, BUILT_IN_THREAD_BRANDS, ORGANIZER, type Materials } from "@/core/pattern/brands";
import type { PatternUses } from "@/core/presets/presets";
import { NO_LOCKS, type UsesLocks } from "@/core/pattern/uses";
import { InlineName } from "../common/InlineName";
import { KeyIconView } from "../common/KeyIcon";
import { QUARTER } from "../common/sampleParts";
import { defaultCanvasTheme } from "@/render/theme";
import type { PaletteSlot } from "@/core/pattern/palette";
import { useBrandLabel } from "./brandLabel";
import { BaseSwitch, CountSelect } from "../common/base";
import s from "./threads.module.css";
import { Card, Check, Chip, Choice, Select } from "../kit";

/* each kind drawn as the key draws it, in one sample blue floss */
const FLOSS = { hex: "#48688c", ink: "#ffffff", sym: "", n: 2, st: "full" } as const;
const STAR = { id: "sample", name: "", w: 2, h: 2, lines: [{ x1: 0, y1: 1, x2: 2, y2: 1 }, { x1: 1, y1: 0, x2: 1, y2: 2 }, { x1: 0, y1: 0, x2: 2, y2: 2 }, { x1: 0, y1: 2, x2: 2, y2: 0 }] };
const SAMPLES: Record<"back" | "knots" | "partials" | "specials", PaletteSlot> = {
  back: { ...FLOSS, t: "back" },
  knots: { ...FLOSS, t: "knot" },
  partials: { ...FLOSS, t: "thread" },
  specials: { ...FLOSS, t: "special", special: STAR },
};

/*
 * What a pattern uses (SPEC §15.63): its kinds of stitches and its materials — the base and count it's stitched on
 * among them (SPEC §15.67) — one model for the New dialog and the side panel. Cross stitch and backstitch are always there; French knots, partial stitches, beads and special stitches
 * each switch on what they add (a key tab, the toolbar's partial tool). Floss and beads are one brand each, picked from
 * a list — or several brands, or a numbered organizer. Nothing else turns a feature on or off.
 */

/**
 * The form, a card each: the base and count it's stitched on, floss, beads — how they come, then which brands — and
 * the stitches (cross stitch always; each other kind a switch saying what it adds). What the design already has is
 * locked on, saying why. `compact`, in the side panel: no base there, Fabric has it (SPEC §15.69).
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
  const t = useTranslations("patternUses"), tf = useTranslations("fabric");
  const m = value.materials, beads = !m.noBeads;
  const set = (patch: Partial<PatternUses>) => onChange({ ...value, ...patch });
  const setM = (patch: Partial<Materials>) => onChange({ ...value, materials: { ...m, ...patch } });
  const kind = (id: keyof typeof SAMPLES) => (
    <Check kind="switch" onChange={(on) => set({ [id]: on })} checked={value[id]} disabled={locks[id] && value[id]} aria-label={t(id)} labelTestId={`uses-${id}`}
      title={locks[id] && value[id] ? t(`${id}Used`) : undefined} picture={<KeyIconView slot={SAMPLES[id]} part={id === "partials" ? QUARTER : undefined} size={22} view="color" theme={defaultCanvasTheme} fabric={value.fabric.colour} />} hint={locks[id] && value[id] ? t(`${id}Used`) : t(`${id}Short`)}>
      {t(id)}
    </Check>
  );
  const f = value.fabric;
  const setF = (patch: Partial<PatternUses["fabric"]>) => onChange({ ...value, fabric: { ...f, ...patch } });
  return (
    <div className={s.uses} data-testid="pattern-uses">
      {!compact && (
        <Card block icon="cloth" title={t("base")} testId="uses-fabric" actions={<BaseSwitch value={f.base} onChange={(base) => setF({ base })} />}>
          <Choice label={tf("count")}>
            <CountSelect value={f.count} onChange={(count) => setF({ count })} />
          </Choice>
        </Card>
      )}
      <MaterialPick kind="threads" brands={m.brands} choices={threadChoices} defaults={BUILT_IN_THREAD_BRANDS} locked={locks.threads}
        onChange={(brands, only) => setM({ brands, onlyBrand: only })} />
      <MaterialPick kind="beads" brands={m.beadBrands} choices={beadChoices} defaults={BUILT_IN_BEAD_BRANDS} locked={locks.beadBrands}
        none={!beads} noneLocked={locks.beads} onNone={(noBeads) => setM({ noBeads })}
        onChange={(beadBrands, only) => setM({ beadBrands, onlyBeadBrand: only, noBeads: false })} />
      <Card block icon="stitch" title={t("stitches")} meta={t("crossAlways")}>
        <div className={s.kinds}>
          {kind("back")}
          {kind("knots")}
          {kind("partials")}
          {kind("specials")}
        </div>
      </Card>
      {children}
    </div>
  );
}


type Mode = "none" | "one" | "several" | "organizer";

/**
 * Floss (or beads): first how they come — **One brand** (the usual), **Several brands**, a **Numbered organizer**;
 * for beads also **No beads** — picked from a list; then, for a brand or brands, the brands as chips: one picked,
 * or several ticked, and **＋ Your own** to name one. Brands the key uses stay; modes they rule out are greyed.
 */
function MaterialPick({ kind, brands, choices, defaults, locked, none, noneLocked, onNone, onChange }: {
  kind: "threads" | "beads";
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
  const why = noneLocked ? t("beadsUsed") : modes.some(off) ? t("modeLocked") : undefined;
  return (
    <Card block icon={kind === "threads" ? "spool" : "bead"} title={title} testId={`uses-${kind}`}
      actions={<Select size="sm" className={s.modes} label={title} testId={`uses-${kind}-mode`} value={mode} onChange={setMode} title={why}
        options={modes.map((x) => ({ value: x, label: t(`mode_${x}`), disabled: off(x) }))} />}>
      <div data-pick-body>
        {(mode === "one" || mode === "several") && (
          <div className={s.chips} role="group" aria-label={title} data-testid={`materials-${kind}`}>
            {all.map((b) => {
              const on = brands.includes(b);
              const fixed = mode === "several" ? locked.has(b) || (on && brands.length === 1) : !on && usedBrands.length > 0;
              return (
                <Chip key={b} testId="uses-brand" pressed={on} disabled={fixed} title={locked.has(b) ? t("brandUsed", { brand: label(b) }) : undefined} onClick={() => chip(b)}>
                  {label(b)}
                </Chip>
              );
            })}
            {naming ? (
              <InlineName className={s.chipNew} testId="uses-brand-name" label={t("brandName")} onDone={add} onCancel={() => setNaming(false)} />
            ) : (
              <Chip add testId="uses-brand-add" onClick={() => setNaming(true)}>{t("newBrand")}</Chip>
            )}
          </div>
        )}
        {mode === "organizer" && <p className={s.hint}>{t(kind === "threads" ? "organizerThreads" : "organizerBeads")}</p>}
        {mode === "none" && <p className={s.hint}>{t("noBeadsHint")}</p>}
      </div>
    </Card>
  );
}
