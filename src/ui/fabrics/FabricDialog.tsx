"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { DMC, DMC_BY_CODE, dmcLabel } from "@/core/catalog/catalog";
import { FABRIC_TYPES, lookHex, type Fabric, type FabricType, type Look } from "@/core/fabrics/fabrics";
import { cx, ui } from "../common/widgets";
import s from "../threads/threadDialog.module.css";

const HEX = /^#?[0-9a-f]{6}$/i;
const asHex = (v: string) => `#${v.replace("#", "").toUpperCase()}`;
/** DMC numbers as typed: "ecru" is Ecru, "blanc" is White (as it is saved). */
const dmcCode = (v: string) => {
  const t = v.trim();
  return [...DMC_BY_CODE.keys()].find((c) => c.toLowerCase() === t.toLowerCase()) ?? (t.toLowerCase() === "blanc" ? "White" : t);
};

export type FabricFields = Omit<Fabric, "id" | "checked" | "own">;

/**
 * Add or change one of your own fabrics (SPEC §15.69): maker, article, type, count, material, its colour's number and
 * name, and how it looks — like one DMC, a blend of up to three DMC, or a colour of its own. The same dialog as the
 * Floss and Beads pages' (header, labelled fields, the footer's actions).
 */
export function FabricDialog({ makers, initial, editing, onSave, onDelete, onClose }: {
  makers: readonly string[];
  initial: FabricFields;
  editing: boolean;
  onSave: (f: FabricFields) => void | Promise<void>;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("fabricsPage");
  const id = useId();
  const [v, set] = useState(initial);
  const [mode, setMode] = useState<"dmc" | "hex">(initial.look && "hex" in initial.look ? "hex" : "dmc");
  const [codes, setCodes] = useState<string[]>(initial.look && "dmc" in initial.look ? initial.look.dmc.map(dmcLabel) : [""]);
  const [hex, setHex] = useState(initial.look && "hex" in initial.look ? initial.look.hex : "#F2EEE4");
  const [count, setCount] = useState(String(initial.count));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const dmc = codes.map(dmcCode).filter(Boolean);
  const look: Look | null = mode === "hex" ? (HEX.test(hex) ? { hex: asHex(hex) } : null) : dmc.length && dmc.every((c) => DMC_BY_CODE.has(c)) ? { dmc } : null;
  const n = Number(count.replace(",", "."));
  const errors = {
    maker: v.maker.trim() ? null : t("needMaker"),
    line: v.line.trim() ? null : t("needLine"),
    count: n >= 5 && n <= 60 ? null : t("needCount"),
    look: look ? null : t(mode === "hex" ? "needHex" : "needDmc"),
  };
  const err = (k: keyof typeof errors) => (tried ? errors[k] : null);
  const submit = async () => {
    setTried(true);
    if (Object.values(errors).some(Boolean) || !look) return;
    setBusy(true);
    await onSave({ ...v, maker: v.maker.trim(), line: v.line.trim(), material: v.material.trim(), code: v.code.trim(), colourName: v.colourName.trim(), count: n, look, ...(v.article?.trim() ? { article: v.article.trim() } : { article: undefined }) });
    setBusy(false);
  };
  const preview = lookHex(look);

  return (
    <div className={s.backdrop} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className={s.dialog} role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} data-testid="fabric-dialog" noValidate onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}>
        <header className={s.head}>
          <h2 id={`${id}-title`}>{editing ? t("editTitle") : t("newTitle")}</h2>
          <button type="button" className={s.close} onClick={onClose} aria-label={t("close")} title={t("close")}>✕</button>
        </header>
        <div className={s.body}>
          <div className={s.pair}>
            <div className={s.field}>
              <label htmlFor={`${id}-maker`}>{t("maker")}<i aria-hidden="true">*</i></label>
              <input id={`${id}-maker`} className={cx(ui.input, s.input)} list={`${id}-makers`} autoComplete="off" autoFocus aria-invalid={!!err("maker")} value={v.maker} onChange={(e) => set({ ...v, maker: e.target.value })} />
              <datalist id={`${id}-makers`}>{makers.map((m) => <option key={m} value={m} />)}</datalist>
              {err("maker") && <p className={s.error} role="alert">{err("maker")}</p>}
            </div>
            <div className={s.field}>
              <label htmlFor={`${id}-line`}>{t("line")}<i aria-hidden="true">*</i></label>
              <input id={`${id}-line`} className={cx(ui.input, s.input)} placeholder={t("lineExample")} autoComplete="off" aria-invalid={!!err("line")} value={v.line} onChange={(e) => set({ ...v, line: e.target.value })} />
              {err("line") && <p className={s.error} role="alert">{err("line")}</p>}
            </div>
          </div>
          <div className={s.field}>
            <label>{t("type")}</label>
            <div className={ui.seg} role="radiogroup" aria-label={t("type")}>
              {FABRIC_TYPES.map((x: FabricType) => (
                <button key={x} type="button" role="radio" aria-checked={v.type === x} className={cx(v.type === x && ui.on)} onClick={() => set({ ...v, type: x })}>{t(`type_${x}`)}</button>
              ))}
            </div>
          </div>
          <div className={s.pair}>
            <div className={s.field}>
              <label htmlFor={`${id}-count`}>{t("count")}<i aria-hidden="true">*</i></label>
              <input id={`${id}-count`} className={cx(ui.input, s.input)} inputMode="decimal" aria-invalid={!!err("count")} value={count} onChange={(e) => setCount(e.target.value)} />
              {err("count") && <p className={s.error} role="alert">{err("count")}</p>}
            </div>
            <div className={s.field}>
              <label htmlFor={`${id}-article`}>{t("articleField")}<span>{t("optional")}</span></label>
              <input id={`${id}-article`} className={cx(ui.input, s.input)} autoComplete="off" value={v.article ?? ""} onChange={(e) => set({ ...v, article: e.target.value })} />
            </div>
          </div>
          <div className={s.field}>
            <label htmlFor={`${id}-material`}>{t("material")}<span>{t("optional")}</span></label>
            <input id={`${id}-material`} className={cx(ui.input, s.input)} placeholder={t("materialExample")} autoComplete="off" value={v.material} onChange={(e) => set({ ...v, material: e.target.value })} />
          </div>
          <div className={s.pair}>
            <div className={s.field}>
              <label htmlFor={`${id}-code`}>{t("colourCode")}<span>{t("optional")}</span></label>
              <input id={`${id}-code`} className={cx(ui.input, s.input)} autoComplete="off" value={v.code} onChange={(e) => set({ ...v, code: e.target.value })} />
            </div>
            <div className={s.field}>
              <label htmlFor={`${id}-cname`}>{t("colourName")}<span>{t("optional")}</span></label>
              <input id={`${id}-cname`} className={cx(ui.input, s.input)} autoComplete="off" value={v.colourName} onChange={(e) => set({ ...v, colourName: e.target.value })} />
            </div>
          </div>
          <div className={s.field}>
            <label>{t("looksLike")}<i aria-hidden="true">*</i></label>
            <div className={ui.seg} role="radiogroup" aria-label={t("looksLike")}>
              <button type="button" role="radio" aria-checked={mode === "dmc"} className={cx(mode === "dmc" && ui.on)} onClick={() => setMode("dmc")}>{t("lookDmc")}</button>
              <button type="button" role="radio" aria-checked={mode === "hex"} className={cx(mode === "hex" && ui.on)} onClick={() => setMode("hex")}>{t("lookHex")}</button>
            </div>
            <div className={s.colour}>
              <span className={s.chip} style={{ background: preview ?? "transparent" }} aria-hidden />
              {mode === "dmc" ? (
                <>
                  {codes.map((c, i) => (
                    <input key={i} className={cx(ui.input, s.input, s.hex)} list={`${id}-dmc`} aria-label={t("dmcNumber", { n: i + 1 })} placeholder="DMC" autoComplete="off" value={c} data-testid={`fabric-dmc-${i}`} onChange={(e) => setCodes(codes.map((x, j) => (j === i ? e.target.value : x)))} />
                  ))}
                  {codes.length < 3 && <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => setCodes([...codes, ""])}>{t("blendMore")}</button>}
                  {codes.length > 1 && <button type="button" className={cx(ui.btn, ui.sm, ui.ghost)} onClick={() => setCodes(codes.slice(0, -1))} aria-label={t("blendLess")}>−</button>}
                  <datalist id={`${id}-dmc`}>{DMC.map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}</datalist>
                </>
              ) : (
                <>
                  <label className={s.chip} style={{ background: HEX.test(hex) ? asHex(hex) : "transparent" }}>
                    <input type="color" aria-label={t("lookHex")} value={HEX.test(hex) ? asHex(hex).toLowerCase() : "#000000"} onChange={(e) => setHex(e.target.value.toUpperCase())} />
                  </label>
                  <input className={cx(ui.input, s.input, s.hex)} spellCheck={false} maxLength={7} value={hex} onChange={(e) => setHex(e.target.value)} />
                </>
              )}
            </div>
            {err("look") ? <p className={s.error} role="alert">{err("look")}</p> : <p className={s.help}>{t(mode === "dmc" ? "lookDmcHelp" : "lookHexHelp")}</p>}
          </div>
        </div>
        <footer className={s.foot}>
          {editing && onDelete && <button type="button" className={cx(ui.btn, ui.deleteText, s.delete)} onClick={onDelete}>{t("delete")}</button>}
          <span className={s.spacer} />
          <button type="button" className={ui.btn} onClick={onClose}>{t("cancel")}</button>
          <button type="submit" className={cx(ui.btn, ui.primary)} disabled={busy} data-testid="fabric-save">{editing ? t("save") : t("addButton")}</button>
        </footer>
      </form>
    </div>
  );
}
