"use client";

import { FABRIC_TYPES, type FabricType } from "@/core/fabrics/fabrics";
import { CODE } from "@/core/text/limits";
import { BrandField } from "../common/BrandField";
import { dialogStyles } from "../common/materialsStyles";
import { Modal } from "../common/widgets";
import { Button, Card, IconButton, PickField, Field, ModalClose, ModalFoot, Tabs, TextField } from "../kit";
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
      icon="cloth"
      title={editing ? t("editTitle") : t("newTitle")} help="floss#own-fabric"
      onClose={onClose}
      onSubmit={() => void submit()}
      testId="fabric-dialog"
      foot={
        <ModalFoot>
          {editing && onDelete && <Button variant="dangerText" testId="fabric-delete" className={dialogStyles.delete} onClick={onDelete}>{t("delete")}</Button>}
          <span className={dialogStyles.spacer} />
          <ModalClose>{t("cancel")}</ModalClose>
          <Button type="submit" variant="primary" busy={busy} testId="fabric-save">{editing ? t("save") : t("addButton")}</Button>
        </ModalFoot>
      }
    >
      <div className={dialogStyles.fields}>
        <div className={dialogStyles.pair}>
          <Field label={t("maker")} required error={err("maker")}>
            <BrandField required testId="fabric-maker" autoFocus value={v.maker} onChange={text("maker")} brands={makers} />
          </Field>
          <Field label={t("line")} required error={err("line")}>
            <BrandField what="line" required placeholder={t("lineExample")} value={v.line} onChange={pickLine} brands={lines} testId="fabric-line" />
          </Field>
        </div>
        <div className={dialogStyles.pair}>
          <Field group label={t("type")}>
            <Tabs label={t("type")} testId="fabric-type" value={v.type} onChange={(type) => set({ ...v, type })} options={FABRIC_TYPES.map((x: FabricType) => ({ value: x, label: t(`type_${x}`) }))} />
          </Field>
          <Field label={t("count")} required error={err("count")}>
            <TextField inputMode="decimal" testId="own-fabric-count" value={count} onChange={setCount} />
          </Field>
        </div>
        <div className={dialogStyles.pair}>
          <Field label={t("colourCode")}>
            <TextField autoComplete="off" placeholder={t("optional")} maxLength={CODE} testId="fabric-code" value={v.code} onChange={text("code")} />
          </Field>
          <Field label={t("colourName")}>
            <TextField autoComplete="off" placeholder={t("optional")} testId="fabric-colour-name" value={v.colourName} onChange={text("colourName")} />
          </Field>
        </div>
        <Card block icon="cloth" title={t("looksLike")}>
          <Field group error={err("look")} hint={t(mode === "dmc" ? "lookDmcHelp" : "lookHexHelp")}>
            <>
              <Tabs label={t("looksLike")} testId="own-fabric-look" value={mode} onChange={setMode} options={[{ value: "dmc", label: t("lookDmc") }, { value: "hex", label: t("lookHex") }]} />
              <div className={dialogStyles.colour}>
                {mode === "dmc" ? (
                  <>
                    <span className={dialogStyles.chip} style={{ background: preview ?? "transparent" }} aria-hidden />
                    {codes.map((c, i) => (
                      <PickField key={i} className={dialogStyles.hex} options={dmcOptions} label={t("dmcNumber", { n: i + 1 })} placeholder="DMC" value={c} testId={`fabric-dmc-${i}`} onChange={(x) => setCodes(codes.map((y, j) => (j === i ? x : y)))} />
                    ))}
                    {codes.length < 3 && <Button icon="plus" testId="fabric-blend-add" onClick={() => setCodes([...codes, ""])}>{t("blendMore")}</Button>}
                    {codes.length > 1 && <IconButton icon="minus" testId="fabric-blend-less" label={t("blendLess")} onClick={() => setCodes(codes.slice(0, -1))} />}
                  </>
                ) : (
                  <>
                    <label className={dialogStyles.chip} style={{ background: isHex(hex) ? asHex(hex) : "transparent" }}>
                      <input type="color" data-testid="fabric-hex-pick" aria-label={t("lookHex")} value={isHex(hex) ? asHex(hex).toLowerCase() : "#000000"} onChange={(e) => setHex(e.target.value.toUpperCase())} />
                    </label>
                    <TextField className={dialogStyles.hex} testId="fabric-hex" spellCheck={false} maxLength={7} value={hex} onChange={setHex} aria-label={t("lookHex")} />
                  </>
                )}
              </div>
            </>
          </Field>
        </Card>
      </div>
    </Modal>
  );
}
