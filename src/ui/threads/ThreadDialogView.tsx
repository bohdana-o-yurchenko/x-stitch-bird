"use client";

import { asHex } from "@/core/catalog/ownColour";
import { CODE } from "@/core/text/limits";
import { BrandField } from "../common/BrandField";
import { dialogStyles } from "../common/materialsStyles";
import { cx, Modal } from "../common/widgets";
import { Button, Field, ModalClose, ModalFoot, TextField } from "../kit";
import type { ThreadDialogVM } from "./useThreadDialog";

const isHex = (v: string) => /^#?[0-9a-f]{6}$/i.test(v);

export function ThreadDialogView({ kind, brands, seriesOf, editing, onDelete, onDuplicate, onClose, t, f, v, set, hex, setHex, busy, first, submit, shown, title, err }: ThreadDialogVM & {
  kind: "thread" | "bead";
  brands: readonly string[];
  seriesOf: (brand: string) => readonly string[];
  editing: boolean;
  onDelete?: () => void;
  onDuplicate?: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      narrow
      icon={kind === "bead" ? "bead" : "spool"}
      title={title} help="floss#own-colours"
      onClose={onClose}
      onSubmit={() => void submit()}
      testId="thread-dialog"
      foot={
        <ModalFoot>
          {editing && onDelete && (
            <Button variant="dangerText" testId="colour-delete" className={dialogStyles.delete} onClick={onDelete}>{t("delete")}</Button>
          )}
          {editing && onDuplicate && <Button onClick={onDuplicate} testId="thread-duplicate">{t("duplicate")}</Button>}
          <span className={dialogStyles.spacer} />
          <ModalClose>{t("cancel")}</ModalClose>
          <Button type="submit" testId="colour-save" variant="primary" busy={busy}>{editing ? t("save") : t("add")}</Button>
        </ModalFoot>
      }
    >
      <div className={dialogStyles.fields}>
        <Field label={f("brand")} required error={err("brand")} hint={t("brandHelp")}>
          <BrandField required testId="colour-brand" value={v.brand} onChange={(brand) => set({ ...v, brand })} brands={brands}
            placeholder={f(kind === "bead" ? "brandBeadExample" : "brandExample")} />
        </Field>

        <Field label={f("series")} optional={f("optional")}>
          <BrandField what="series" value={v.series} onChange={(series) => set({ ...v, series })} brands={seriesOf(v.brand)}
            placeholder={f("seriesExample")} testId="thread-series" />
        </Field>

        <div className={dialogStyles.pair}>
          <Field label={f("code")} required error={err("code")}>
            <TextField ref={first} testId="colour-code" aria-required="true" autoComplete="off" maxLength={CODE} value={v.code} onChange={(code) => set({ ...v, code })} />
          </Field>
          <Field label={f("colour")} required error={err("hex")}>
            <div className={dialogStyles.colour}>
              <span className={cx(dialogStyles.chip, kind === "bead" && dialogStyles.round)} style={{ background: shown }} title={f("colour")}>
                <input
                  type="color" data-testid="colour-hex-pick"
                  aria-label={f("colour")}
                  value={isHex(hex) ? asHex(hex).toLowerCase() : "#000000"}
                  onChange={(e) => setHex(e.target.value.toUpperCase())}
                />
              </span>
              <TextField className={dialogStyles.hex} testId="colour-hex" spellCheck={false} autoComplete="off" maxLength={7} value={hex} onChange={setHex}
                onBlur={() => isHex(hex) && setHex(asHex(hex))} />
            </div>
          </Field>
        </div>

        <Field label={f("name")} optional={f("optional")}>
          <TextField autoComplete="off" value={v.name} testId="colour-name" onChange={(name) => set({ ...v, name })} />
        </Field>
      </div>
    </Modal>
  );
}
