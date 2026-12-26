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
      title={title} help="floss#own-colours"
      closeLabel={t("close")}
      onClose={onClose}
      onSubmit={() => void submit()}
      testId="thread-dialog"
      foot={
        <ModalFoot>
          {editing && onDelete && (
            <Button variant="dangerText" className={dialogStyles.delete} onClick={onDelete}>{t("delete")}</Button>
          )}
          {editing && onDuplicate && <Button onClick={onDuplicate} testId="thread-duplicate">{t("duplicate")}</Button>}
          <span className={dialogStyles.spacer} />
          <ModalClose>{t("cancel")}</ModalClose>
          <Button type="submit" variant="primary" busy={busy}>{editing ? t("save") : t("add")}</Button>
        </ModalFoot>
      }
    >
      <div className={dialogStyles.fields}>
        <Field size="md" label={f("brand")} required error={err("brand")} hint={t("brandHelp")}>
          {(ids) => (
            <BrandField id={ids.id} invalid={ids.invalid} describedBy={ids.describedBy} required value={v.brand} onChange={(brand) => set({ ...v, brand })} brands={brands}
              placeholder={f(kind === "bead" ? "brandBeadExample" : "brandExample")} />
          )}
        </Field>

        <Field size="md" label={f("series")} optional={f("optional")}>
          {(ids) => (
            <BrandField id={ids.id} what="series" value={v.series} onChange={(series) => set({ ...v, series })} brands={seriesOf(v.brand)}
              placeholder={f("seriesExample")} testId="thread-series" />
          )}
        </Field>

        <div className={dialogStyles.pair}>
          <Field size="md" label={f("code")} required error={err("code")}>
            {(ids) => <TextField ref={first} id={ids.id} aria-required="true" error={ids.invalid} aria-describedby={ids.describedBy} autoComplete="off" maxLength={CODE} value={v.code} onChange={(code) => set({ ...v, code })} />}
          </Field>
          <Field size="md" label={f("colour")} required error={err("hex")}>
            {(ids) => (
              <div className={dialogStyles.colour}>
                <label className={cx(dialogStyles.chip, kind === "bead" && dialogStyles.round)} style={{ background: shown }} title={f("colour")}>
                  <input
                    type="color"
                    aria-label={f("colour")}
                    value={isHex(hex) ? asHex(hex).toLowerCase() : "#000000"}
                    onChange={(e) => setHex(e.target.value.toUpperCase())}
                  />
                </label>
                <TextField id={ids.id} className={dialogStyles.hex} error={ids.invalid} aria-describedby={ids.describedBy} spellCheck={false} autoComplete="off" maxLength={7} value={hex} onChange={setHex}
                  onBlur={() => isHex(hex) && setHex(asHex(hex))} />
              </div>
            )}
          </Field>
        </div>

        <Field size="md" label={f("name")} optional={f("optional")}>
          {(ids) => <TextField id={ids.id} autoComplete="off" value={v.name} onChange={(name) => set({ ...v, name })} />}
        </Field>
      </div>
    </Modal>
  );
}
