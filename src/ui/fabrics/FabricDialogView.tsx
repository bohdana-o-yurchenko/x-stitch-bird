"use client";

import { FABRIC_TYPES, type FabricType } from "@/core/fabrics/fabrics";
import { CODE } from "@/core/text/limits";
import { BrandField } from "../common/BrandField";
import { dialogStyles } from "../common/materialsStyles";
import { Modal } from "../common/widgets";
import { Button, ButtonGroup, Combobox, Field, ModalClose, ModalFoot, TextField } from "../kit";
import type { FabricDialogVM } from "./useFabricDialog";

const isHex = (v: string) => /^#?[0-9a-f]{6}$/i.test(v);
const asHex = (v: string) => `#${v.replace("#", "").toUpperCase()}`;

export function FabricDialogView({ makers, editing, onDelete, onClose, t, v, set, mode, setMode, codes, setCodes, hex, setHex, count, setCount, busy, err, submit, preview, dmcOptions, text, lines, pickLine }: FabricDialogVM & {
  makers: readonly string[];
  editing: boolean;
  onDelete?: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      narrow
      title={editing ? t("editTitle") : t("newTitle")} help="floss#own-fabric"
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
                    <label className={dialogStyles.chip} style={{ background: isHex(hex) ? asHex(hex) : "transparent" }}>
                      <input type="color" aria-label={t("lookHex")} value={isHex(hex) ? asHex(hex).toLowerCase() : "#000000"} onChange={(e) => setHex(e.target.value.toUpperCase())} />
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
