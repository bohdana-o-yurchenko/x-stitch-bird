"use client";

import { useTranslations } from "next-intl";
import { beadShape } from "@/core/catalog/beadShapes";
import type { ColorEntry } from "@/core/color/colorEntry";
import { entryKind, usesLineStyles } from "@/core/entryKinds/registry";
import { ORGANIZER } from "@/core/pattern/brands";
import type { PaletteSlot } from "@/core/pattern/palette";
import type { StitchTypeId } from "@/core/pattern/types";
import { Swatch, cx, ui } from "../../common/widgets";
import { KeyIcon } from "../../common/KeyIcon";
import { useTranslate } from "../../i18n/labels";
import { BlendFinder } from "./BlendFinder";
import { SymbolPicker } from "./SymbolPicker";
import { useSpecialName } from "../../common/specialName";
import { SpecialPicker } from "./SpecialPicker";
import { ColourPicker } from "./ColourPicker";
import { IconChoice } from "./IconChoice";
import { LineInkPicker } from "./LineInkPicker";
import type { KeyEntryFormVM } from "./useKeyEntryForm";
import s from "./keyEntry.module.css";
import { HelpLink } from "../../common/HelpLink";
import { Button, ButtonGroup, groupClass, GroupItem, groupOnClass, IconButton, Select } from "../../kit";

// each stitch-type card shows that stitch in the chosen colour (grey until one is picked)
const stitchSample = (st: StitchTypeId, colour: ColorEntry | undefined): PaletteSlot =>
  st === "point"
    ? { hex: colour?.thread?.hex ?? "#8C8378", ink: "#fff", sym: "", t: "combo", st, n: 2, bead: { hex: colour?.bead?.hex ?? "#C9B27C", ink: "#000", shape: beadShape(colour?.bead?.series) } }
    : { hex: colour?.thread?.hex ?? colour?.hex ?? "#8C8378", ink: "#fff", sym: "", t: "thread", st, n: 2 };
const beadSample = (st: StitchTypeId, colour: ColorEntry | undefined): PaletteSlot => {
  const hex = colour?.hex ?? "#C9B27C";
  return { hex, ink: "#000", sym: "", t: "bead", st, n: 1, bead: { hex, ink: "#000", shape: beadShape(colour?.series) } };
};

/** The key form as it looks: the kind, the colour lines with one list under them, the stitch, the symbol, the preview. */
export function KeyEntryView({
  root, d, update, close, commit, canSave, editing, kinds, setType, whyNot, kindBefore, specialsHere, special, picking, slid, openPicker, closePicker, pickSpecial, lines, at, setLine, pick,
  setStrands, removeLine, setMode, setBlend, blend, canAddFloss, addFloss, stitchChoices, symbols, used, pickSymbol, setInk, colour, slot, label, repeats,
}: KeyEntryFormVM) {
  const t = useTranslations("keyDialog");
  const tr = useTranslate();
  const specialNameOf = useSpecialName();
  const kind = entryKind(d.t);
  const current = lines[at]!;
  const okLabel = repeats !== null ? (editing ? t("saveAnyway") : t("addAnyway")) : editing ? t("save") : t("add");

  const colourText = ({ entry: e, kind: k }: (typeof lines)[number]) =>
    e ? <><b>{e.brand === "DMC" || e.brand === ORGANIZER || k === "bead" ? e.code : `${e.brand} ${e.code}`}</b><span className={s.lineName}>{e.name}</span></> : <span className={ui.hint}>{t("pickFromList")}</span>;

  return (
    <div ref={root} className={s.form} data-shrink role="dialog" aria-label={editing ? t("editTitle") : t("addTitle")} data-testid="key-form" data-no-shortcuts>
      <div className={s.formHead}>
        <h3>{editing ? t("editTitle") : t("addTitle")}<HelpLink to="key#types" /></h3>
        <IconButton label={tr("dialogs.close")} onClick={close}>✕</IconButton>
      </div>

      {picking ? (
        <SpecialPicker value={d.t === "special" ? d.special : ""} hex={colour?.hex ?? "#8C8378"} onBack={closePicker} onPick={pickSpecial}
          refusal={(id) => whyNot("special", id)} />
      ) : (
      <>
      <div className={cx(s.formBody, slid && s.slideBack)}>
        {d.t === "special" ? (() => {
          // a special stitch (SPEC §15.65): the same selector, two ways — back to the other kinds (not once it's on the
          // chart), or on to the special stitches; that side is where the entry is, so it's the one picked
          const locked = whyNot(kindBefore);
          return (
            <div className={cx(groupClass({ look: "pill" }), s.twoWay)} data-testid="special-nav">
              <button type="button" aria-disabled={!!locked || undefined} title={locked ?? undefined} className={cx(locked && s.tabOff)} data-testid="other-kinds" onClick={() => !locked && setType(kindBefore)}>
                <span aria-hidden>‹</span> {t("otherKinds")}
              </button>
              <button type="button" className={groupOnClass} data-testid="special-open" onClick={openPicker}>
                {tr("specials.pickerTitle")} <span aria-hidden>›</span>
              </button>
            </div>
          );
        })() : kinds.length + (specialsHere ? 1 : 0) > 1 && (
          // one kind only (cross stitch): no selector at all
          <ButtonGroup look="pill" label={t("type")} testId="entry-type">
            {kinds.map((k) => {
              // on the chart: the kinds it can't become are greyed, their hint says why. Not `disabled`: a disabled
              // button gets no pointer, so no hint either
              const locked = k.id !== d.t ? whyNot(k.id) : null;
              return (
                <GroupItem key={k.id} on={d.t === k.id} aria-disabled={!!locked || undefined} aria-label={t(`types.${k.id}`)} title={locked ?? t(`types.${k.id}`)} className={cx(locked && s.tabOff)} data-kind={k.id} onClick={() => !locked && setType(k.id)}>{t(`typesShort.${k.id}`)}</GroupItem>
              );
            })}
            {specialsHere && (() => {
              // the last, an arrow: it opens the special stitches to pick from
              const locked = whyNot("special");
              return (
                <button type="button" aria-label={t("types.special")} aria-disabled={!!locked || undefined} title={locked ?? t("types.special")} className={cx(s.tabSpecial, locked && s.tabOff)} data-kind="special" onClick={() => !locked && openPicker()}>
                  {t("typesShort.special")} <span aria-hidden>›</span>
                </button>
              );
            })()}
          </ButtonGroup>
        )}

        {special && (
          // the special stitch chosen: a card of its own — its drawing, name and size (another is picked from the
          // selector above)
          <div className={s.specialNow} data-testid="special-now">
            <KeyIcon slot={{ hex: colour?.hex ?? "#8C8378", ink: "#fff", sym: "line:solid", t: "special", st: "full", n: 2, special }} size={40} view="color" />
            <span className={s.specialNowText}>
              <b>{specialNameOf(special)}</b>
              <small>{tr("specials.dims", { w: special.w, h: special.h })}</small>
            </span>
          </div>
        )}

        <div className={s.group}>
          <div className={s.inline}>
            <span className={s.label}>{t("colour")}</span>
            <span className={s.spacer} />
            {kind.fields.includes("blend") && (
              <ButtonGroup mode="pressed">
                <GroupItem on={d.mode === "single"} onClick={() => setMode("single")}>{t("single")}</GroupItem>
                <GroupItem on={d.mode === "blend"} onClick={() => setMode("blend")}>{t("blend")}</GroupItem>
              </ButtonGroup>
            )}
          </div>
          <div className={s.lines}>
            {lines.map((l, i) => (
              <div key={i} className={cx(s.line, i === at && s.lineOn)} data-testid="colour-line" onClick={() => setLine(i)}>
                <Swatch entry={l.entry} />
                <div className={s.lineText}>
                  <span className={s.lineLabel}>{l.slot !== undefined ? t("flossN", { n: l.slot + 1 }) : l.kind === "bead" ? t("beadLine") : t("floss")}</span>
                  <span className={s.lineValue}>{colourText(l)}</span>
                </div>
                {l.strands && (
                  <Select label={t("strands")} value={l.strands.n} onClick={(e) => e.stopPropagation()} onChange={(v) => setStrands(i, Number(v))}>
                    {Array.from({ length: l.strands.max }, (_, n) => n + 1).map((n) => <option key={n} value={n}>{tr("label.strands", { n })}</option>)}
                  </Select>
                )}
                {l.removable && <IconButton label={t("removeFloss")} onClick={(e) => { e.stopPropagation(); removeLine(i); }}>✕</IconButton>}
              </div>
            ))}
            {canAddFloss && (
              <Button size="sm" style={{ alignSelf: "flex-start" }} onClick={addFloss}>{t("addFloss")}</Button>
            )}
          </div>
          <ColourPicker key={`${d.t}:${d.mode}:${at}`} kind={current.kind} selected={current.id ?? ""} onPick={pick} height={150} autoFocus />
          {blend && <BlendFinder onPick={setBlend} />}
        </div>

        {(kind.fields.includes("stitchType") || kind.fields.includes("wraps")) && (
          <div className={s.group}>
            {kind.fields.includes("stitchType") && (
              <IconChoice label={t("stitch")} testId="stitch-type" value={d.st} onPick={(st) => update({ st })}
                options={stitchChoices.map((id) => ({ id, name: `${tr(`stitches.${id}Name`)} · ${tr(`stitches.${id}Sub`)}`, icon: <KeyIcon slot={stitchSample(id, colour)} size={24} view="color" /> }))} />
            )}
            {kind.fields.includes("wraps") && (
              <div className={s.inline}>
                <span className={s.label}>{t("wraps")}</span>
                <Select label={t("wraps")} value={d.wraps} onChange={(v) => update({ wraps: Number(v) })}>
                  {[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
                </Select>
              </div>
            )}
          </div>
        )}

        {d.t === "bead" && (
          <div className={s.group}>
            <IconChoice label={t("placement")} testId="bead-placement" value={d.st === "point" ? "point" : "full"} onPick={(st) => update({ st })}
              options={(["full", "point"] as const).map((id) => ({ id, name: id === "point" ? `${tr("stitches.pointName")} · ${tr("stitches.pointSub")}` : t("placementCell"), icon: <KeyIcon slot={beadSample(id, colour)} size={24} view="color" /> }))} />
          </div>
        )}

        <SymbolPicker value={d.sym} used={used} symbols={symbols} onPick={pickSymbol} />
        {usesLineStyles(d.t) && <LineInkPicker value={d.ink} onPick={setInk} />}

        <div className={s.preview} data-testid="key-preview">
          {slot && label ? (
            <>
              <KeyIcon slot={slot} size={44} view="both" />
              <div><div style={{ fontWeight: 600 }}>{label.title}</div><div className={ui.hint}>{label.sub}</div></div>
            </>
          ) : (
            <span className={ui.hint}>{d.t === "combo" ? t("chooseFlossBead") : d.t === "special" && !special ? t("chooseSpecial") : t("chooseBlend")}</span>
          )}
        </div>
        {repeats !== null && <div className={ui.warn}>{t.rich("duplicate", { entry: repeats, b: (c) => <b>{c}</b> })}</div>}
      </div>

      <div className={s.formFoot}>
        <Button onClick={close}>{tr("dialogs.cancel")}</Button>
        <Button variant="primary" disabled={!canSave} onClick={commit}>{okLabel}</Button>
      </div>
      </>
      )}
    </div>
  );
}
