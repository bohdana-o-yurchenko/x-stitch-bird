"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { beadShape } from "@/core/catalog/beadShapes";
import { entryKind, usesLineStyles } from "@/core/entryKinds/registry";
import { ORGANIZER } from "@/core/pattern/brands";
import type { PaletteSlot } from "@/core/pattern/palette";
import type { EntryKindId, StitchTypeId } from "@/core/pattern/types";
import { KeyIcon } from "../../common/KeyIcon";
import { HelpLink } from "../../common/HelpLink";
import { useSpecialName } from "../../common/specialName";
import { useTranslate } from "../../i18n/labels";
import { Swatch } from "../../common/widgets";
import { Button, Card, Choice, IconButton, Notice, Stepper, Tabs, cx, motion } from "../../kit";
import { ColourPicker } from "./ColourPicker";
import { KeyOpts, type KeyOpt } from "./KeyOpts";
import { LineInkPicker } from "./LineInkPicker";
import { SpecialPicker } from "./SpecialPicker";
import { SymbolPicker } from "./SymbolPicker";
import type { KeyEntryFormVM } from "./useKeyEntryForm";
import s from "./keyForm.module.css";

/** No colour chosen, or none for this kind: a stitch's grey, a bead's gold. */
const GREY = "#8C8378", GOLD = "#C9B27C";

/** A kind or a stitch drawn as it would be on the chart, without a symbol. */
const sample = (t: EntryKindId, st: StitchTypeId, floss: string, bead: string, shape: ReturnType<typeof beadShape>): PaletteSlot =>
  t === "bead"
    ? { hex: bead, ink: "#000", sym: "", t, st, n: 1, bead: { hex: bead, ink: "#000", shape } }
    : { hex: floss, ink: "#fff", sym: usesLineStyles(t) ? "line:solid" : "", t, st, n: 2, ...(t === "combo" ? { bead: { hex: bead, ink: "#000", shape } } : {}) };

/** A part only some kinds have: it comes from its side when the kind changes, and then stays. */
function Arrive({ way, children }: { way: KeyEntryFormVM["way"]; children: ReactNode }) {
  const [from] = useState(way);
  return <div className={from ? motion[from] : undefined}>{children}</div>;
}

/** The key form as it looks: the kind, the colour lines with one list under them, the stitch, the symbol, the preview. */
export function KeyEntryView({
  root, d, update, close, commit, canSave, editing, kinds, setType, whyNot, way, specialsHere, sizeFixed, special, picking, slid, openPicker, closePicker, pickSpecial, lines, at, setLine, pick,
  setStrands, removeLine, setMode, canAddFloss, addFloss, stitchChoices, symbols, used, pickSymbol, setInk, colour, slot, label, repeats,
}: KeyEntryFormVM) {
  const t = useTranslations("keyDialog");
  const tr = useTranslate();
  const specialNameOf = useSpecialName();
  const kind = entryKind(d.t);
  const current = lines[at]!;
  const okLabel = repeats !== null ? (editing ? t("saveAnyway") : t("addAnyway")) : editing ? t("save") : t("add");

  // the thread and the bead the pictures are drawn in
  const floss = d.t === "bead" ? GREY : (colour?.thread?.hex ?? colour?.hex ?? GREY);
  const bead = (d.t === "bead" ? colour?.hex : colour?.bead?.hex) ?? GOLD;
  const shape = beadShape(d.t === "bead" ? colour?.series : colour?.bead?.series);
  const picture = (of: PaletteSlot) => <KeyIcon slot={of} size={24} view="color" />;

  // the kinds, special stitches last; only the chosen one says its word
  const kindOption = (id: EntryKindId): KeyOpt<EntryKindId> => ({
    id,
    name: t(`types.${id}`),
    word: id === d.t ? t(`typesShort.${id}`) : undefined,
    // on the chart: the kinds it can't become are greyed, their hint says why
    locked: id !== d.t ? whyNot(id) : null,
    data: { "data-kind": id },
    face: picture(id === "special" && special ? { ...sample(id, "full", floss, bead, shape), special } : sample(id, "full", floss, bead, shape)),
  });
  const kindOptions = [...kinds.filter((k) => k.id !== "special"), ...(specialsHere || d.t === "special" ? [{ id: "special" as const }] : [])].map((k) => kindOption(k.id));

  const hasStitch = kind.fields.includes("stitchType"), hasWraps = kind.fields.includes("wraps");
  const stitchName = (st: StitchTypeId) => (st === "full" ? tr("stitches.fullSub") : st === "point" ? tr("stitches.point") : tr(`stitches.${st}`));

  const colourText = ({ entry: e, kind: k }: (typeof lines)[number]) =>
    e ? <><b>{e.brand === "DMC" || e.brand === ORGANIZER || k === "bead" ? e.code : `${e.brand} ${e.code}`}</b><span className={s.lineName}>{e.name}</span></> : <span className={s.quiet}>{t("pickFromList")}</span>;

  return (
    <div ref={root} className={s.form} data-shrink role="dialog" aria-label={editing ? t("editTitle") : t("addTitle")} data-testid="key-form" data-no-shortcuts>
      <div className={s.head}>
        <h3>{editing ? t("editTitle") : t("addTitle")}<HelpLink to="key#types" /></h3>
        <IconButton icon="x" variant="quiet" label={tr("dialogs.close")} onClick={close} />
      </div>

      {picking ? (
        <div className={cx(s.body, motion.slideIn)}>
          <SpecialPicker value={d.t === "special" ? d.special : ""} hex={colour?.hex ?? GREY} onBack={closePicker} onPick={pickSpecial}
            refusal={(id) => whyNot("special", id)} sizeFixed={sizeFixed} />
        </div>
      ) : (
      <>
      <div className={cx(s.body, slid && motion.slideBack)}>
        {/* one kind only (cross stitch): no selector at all */}
        {kindOptions.length > 1 && (
          <KeyOpts label={t("type")} testId="entry-type" className={s.kinds} value={d.t} onPick={(id) => (id === "special" ? openPicker() : setType(id))} options={kindOptions} />
        )}

        {special && (
          // the special stitch chosen: its drawing, name and size, and another one
          <div className={s.specialNow} data-testid="special-now">
            <KeyIcon slot={{ hex: floss, ink: "#fff", sym: "line:solid", t: "special", st: "full", n: 2, special }} size={40} view="color" />
            <span className={s.two}>
              <b>{specialNameOf(special)}</b>
              <small>{tr("specials.dims", { w: special.w, h: special.h })}</small>
            </span>
            <Button size="sm" testId="special-open" onClick={openPicker}>{t("another")}</Button>
          </div>
        )}

        <div className={s.colour}>
          <div className={s.colourHead}>
            <span className={s.groupName}>{t("colour")}</span>
            {kind.fields.includes("blend") && (
              <Tabs size="sm" mode="pressed" value={d.mode} onChange={setMode} options={[{ value: "single", label: t("single") }, { value: "blend", label: t("blend") }]} />
            )}
          </div>
          {lines.map((l, i) => (
            <div key={i} className={cx(s.line, i === at && lines.length > 1 && s.lineOn)} data-testid="colour-line" onClick={() => setLine(i)}>
              <Swatch entry={l.entry} />
              <span className={s.two}>
                <small>{l.slot !== undefined ? t("flossN", { n: l.slot + 1 }) : l.kind === "bead" ? t("beadLine") : t("floss")}</small>
                <span className={s.lineValue}>{colourText(l)}</span>
              </span>
              {l.strands && (
                <span onClick={(e) => e.stopPropagation()}>
                  <Stepper size="sm" label={t("strands")} labels={{ dec: t("fewerStrands"), inc: t("moreStrands") }} unit={t("strandsUnit")} value={l.strands.n} min={1} max={l.strands.max} onStep={(by) => setStrands(i, l.strands!.n + by)} />
                </span>
              )}
              {l.removable && <IconButton icon="x" size="sm" variant="quiet" label={t("removeFloss")} onClick={(e) => { e.stopPropagation(); removeLine(i); }} />}
            </div>
          ))}
          {canAddFloss && <Button size="sm" className={s.addFloss} onClick={addFloss}>{t("addFloss")}</Button>}
        </div>

        <ColourPicker key={`${d.t}:${d.mode}:${at}`} kind={current.kind} selected={current.id ?? ""} onPick={pick} autoFocus />

        <Card block className={s.settings}>
          {hasStitch && (
            <Arrive way={way}>
              <Choice group head label={t("stitch")} className={s.set}>
                <KeyOpts label={t("stitch")} testId="stitch-type" value={d.st} onPick={(st) => update({ st })}
                  options={stitchChoices.map((id) => ({ id, name: `${tr(`stitches.${id}Name`)} · ${tr(`stitches.${id}Sub`)}`, face: picture(sample(d.t === "combo" ? "combo" : "thread", id, floss, bead, shape)) }))} />
                <span className={s.chosenName}>{stitchName(d.st)}</span>
              </Choice>
            </Arrive>
          )}
          {hasWraps && (
            <Arrive way={way}>
              <Choice group head label={t("wraps")} className={s.set}>
                <Tabs size="sm" label={t("wraps")} value={d.wraps} onChange={(v) => update({ wraps: v })} options={[1, 2, 3].map((n) => ({ value: n, label: String(n) }))} />
              </Choice>
            </Arrive>
          )}
          {d.t === "bead" && (
            <Arrive way={way}>
              <Choice group head label={t("placement")} className={s.set}>
                <KeyOpts label={t("placement")} testId="bead-placement" value={d.st === "point" ? "point" : "full"} onPick={(st) => update({ st })}
                  options={(["full", "point"] as const).map((id) => ({ id, name: id === "point" ? `${tr("stitches.pointName")} · ${tr("stitches.pointSub")}` : t("placementCell"), face: picture(sample("bead", id, floss, bead, shape)) }))} />
                <span className={s.chosenName}>{d.st === "point" ? tr("stitches.pointName") : t("placementCell")}</span>
              </Choice>
            </Arrive>
          )}
          <SymbolPicker key={String(usesLineStyles(d.t))} value={d.sym} used={used} symbols={symbols} onPick={pickSymbol} />
          {usesLineStyles(d.t) && <Arrive way={way}><LineInkPicker value={d.ink} onPick={setInk} /></Arrive>}
        </Card>
      </div>

      <div className={s.foot}>
        <div className={s.preview} data-testid="key-preview">
          {slot && label ? (
            <>
              <KeyIcon slot={slot} size={44} view="both" />
              <span className={s.two}><b>{label.title}</b><small>{label.sub}</small></span>
            </>
          ) : (
            <span className={s.quiet}>{d.t === "combo" ? t("chooseFlossBead") : d.t === "special" && !special ? t("chooseSpecial") : t("chooseBlend")}</span>
          )}
        </div>
        {repeats !== null && <Notice size="sm">{t.rich("duplicate", { entry: repeats, b: (c) => <b>{c}</b> })}</Notice>}
        <div className={s.buttons}>
          <Button onClick={close}>{tr("dialogs.cancel")}</Button>
          <Button variant="primary" disabled={!canSave} onClick={commit}>{okLabel}</Button>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
