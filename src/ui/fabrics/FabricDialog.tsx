"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { DMC, DMC_BY_CODE, dmcLabel } from "@/core/catalog/catalog";
import { FABRIC_TYPES, lookHex, type Fabric, type FabricType, type Look } from "@/core/fabrics/fabrics";
import { BrandField } from "../common/BrandField";
import { Modal } from "../common/widgets";
import { Button, ButtonGroup, Combobox, Field, ModalClose, ModalFoot, TextField } from "../kit";
import { CODE } from "@/core/text/limits";
import { dialogStyles } from "../common/materialsStyles";

const HEX = /^#?[0-9a-f]{6}$/i;
const asHex = (v: string) => `#${v.replace("#", "").toUpperCase()}`;
/** DMC numbers as typed: "ecru" is Ecru, "blanc" is White (as it is saved). */
const dmcCode = (v: string) => {
  const t = v.trim();
  return [...DMC_BY_CODE.keys()].find((c) => c.toLowerCase() === t.toLowerCase()) ?? (t.toLowerCase() === "blanc" ? "White" : t);
};

export type FabricFields = Omit<Fabric, "id" | "checked" | "own" | "article">;

/**
 * Add or change one of your own fabrics (SPEC §15.69): maker, fabric, type, count, its colour's number and name, and
 * how it looks — like one DMC, a blend of up to three DMC, or a colour of its own. The same dialog as the
 * Floss and Beads pages' (header, labelled fields, the footer's actions). The fabric is one of the maker's (picked —
 * its type and count come along, so a new colour needs only its own fields) or a new one (SPEC §15.103).
 */
export function FabricDialog({ makers, fabrics, initial, editing, onSave, onDelete, onClose }: {
  makers: readonly string[];
  /** Every fabric known (the catalogue's and one's own): the makers' fabrics to pick from. */
  fabrics: readonly Fabric[];
  initial: FabricFields;
  editing: boolean;
  onSave: (f: FabricFields) => void | Promise<void>;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("fabricsPage");
  const [v, set] = useState(initial);
  const [mode, setMode] = useState<"dmc" | "hex">(initial.look && "hex" in initial.look ? "hex" : "dmc");
  const [codes, setCodes] = useState<string[]>(initial.look && "dmc" in initial.look ? initial.look.dmc.map(dmcLabel) : [""]);
  const [hex, setHex] = useState(initial.look && "hex" in initial.look ? initial.look.hex : "#F2EEE4");
  const [count, setCount] = useState(String(initial.count));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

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
    await onSave({ ...v, maker: v.maker.trim(), line: v.line.trim(), code: v.code.trim(), colourName: v.colourName.trim(), count: n, look });
    setBusy(false);
  };
  const preview = lookHex(look);

  const dmcOptions = DMC.map((d) => ({ value: d.code, hint: d.name }));
  const text = (key: keyof FabricFields) => (x: string) => set({ ...v, [key]: x });
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const lines = [...new Set(fabrics.filter((f) => same(f.maker, v.maker)).map((f) => f.line))];
  /** A fabric of the maker's picked: its type, and its count when it comes in one. */
  const pickLine = (line: string) => {
    const of = fabrics.filter((f) => same(f.maker, v.maker) && same(f.line, line));
    const first = of[0];
    if (!first || same(line, v.line)) return set({ ...v, line });
    const counts = [...new Set(of.map((f) => f.count))];
    set({ ...v, line: first.line, type: first.type });
    if (counts.length === 1) setCount(String(counts[0]));
  };

  return (
    <Modal
      narrow
      title={editing ? t("editTitle") : t("newTitle")}
      closeLabel={t("close")}
      onClose={onClose}
      onSubmit={() => void submit()}
      testId="fabric-dialog"
      foot={
        <ModalFoot>
          {editing && onDelete && <Button variant="dangerText" className={dialogStyles.delete} onClick={onDelete}>{t("delete")}</Button>}
          <span className={dialogStyles.spacer} />
          <ModalClose>{t("cancel")}</ModalClose>
          <Button type="submit" variant="primary" busy={busy} testId="fabric-save">{editing ? t("save") : t("addButton")}</Button>
        </ModalFoot>
      }
    >
      <div className={dialogStyles.fields}>
        <div className={dialogStyles.pair}>
          <Field size="md" label={t("maker")} required error={err("maker")}>
            {(ids) => <BrandField id={ids.id} invalid={ids.invalid} describedBy={ids.describedBy} required autoFocus value={v.maker} onChange={text("maker")} brands={makers} />}
          </Field>
          <Field size="md" label={t("line")} required error={err("line")}>
            {(ids) => <BrandField id={ids.id} what="line" invalid={ids.invalid} describedBy={ids.describedBy} required placeholder={t("lineExample")} value={v.line} onChange={pickLine} brands={lines} testId="fabric-line" />}
          </Field>
        </div>
        <Field size="md" group label={t("type")}>
          {() => (
            <ButtonGroup label={t("type")} value={v.type} onChange={(type) => set({ ...v, type })} options={FABRIC_TYPES.map((x: FabricType) => ({ value: x, label: t(`type_${x}`) }))} />
          )}
        </Field>
        <div className={dialogStyles.pair}>
          <Field size="md" label={t("count")} required error={err("count")}>
            {(ids) => <TextField id={ids.id} error={ids.invalid} aria-describedby={ids.describedBy} inputMode="decimal" value={count} onChange={setCount} />}
          </Field>
        </div>
        <div className={dialogStyles.pair}>
          <Field size="md" label={t("colourCode")} optional={t("optional")}>
            {(ids) => <TextField id={ids.id} autoComplete="off" maxLength={CODE} value={v.code} onChange={text("code")} />}
          </Field>
          <Field size="md" label={t("colourName")} optional={t("optional")}>
            {(ids) => <TextField id={ids.id} autoComplete="off" value={v.colourName} onChange={text("colourName")} />}
          </Field>
        </div>
        <Field size="md" group label={t("looksLike")} required error={err("look")} hint={t(mode === "dmc" ? "lookDmcHelp" : "lookHexHelp")}>
          {() => (
            <>
              <ButtonGroup label={t("looksLike")} value={mode} onChange={setMode} options={[{ value: "dmc", label: t("lookDmc") }, { value: "hex", label: t("lookHex") }]} />
              <div className={dialogStyles.colour}>
                <span className={dialogStyles.chip} style={{ background: preview ?? "transparent" }} aria-hidden />
                {mode === "dmc" ? (
                  <>
                    {codes.map((c, i) => (
                      <Combobox key={i} className={dialogStyles.hex} options={dmcOptions} label={t("dmcNumber", { n: i + 1 })} placeholder="DMC" value={c} testId={`fabric-dmc-${i}`} onChange={(x) => setCodes(codes.map((y, j) => (j === i ? x : y)))} />
                    ))}
                    {codes.length < 3 && <Button variant="ghost" size="sm" onClick={() => setCodes([...codes, ""])}>{t("blendMore")}</Button>}
                    {codes.length > 1 && <Button variant="ghost" size="sm" onClick={() => setCodes(codes.slice(0, -1))} aria-label={t("blendLess")}>−</Button>}
                  </>
                ) : (
                  <>
                    <label className={dialogStyles.chip} style={{ background: HEX.test(hex) ? asHex(hex) : "transparent" }}>
                      <input type="color" aria-label={t("lookHex")} value={HEX.test(hex) ? asHex(hex).toLowerCase() : "#000000"} onChange={(e) => setHex(e.target.value.toUpperCase())} />
                    </label>
                    <TextField className={dialogStyles.hex} spellCheck={false} maxLength={7} value={hex} onChange={setHex} aria-label={t("lookHex")} />
                  </>
                )}
              </div>
            </>
          )}
        </Field>
      </div>
    </Modal>
  );
}
