"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ORGANIZER } from "@/core/catalog/catalog";
import { asHex, checkOwnColour } from "@/core/catalog/ownColour";
import { BrandField } from "../common/BrandField";
import { cx, Modal } from "../common/widgets";
import { useBrandLabel } from "./brandLabel";
import type { ThreadFields } from "./ThreadForm";
import { Button, Field, ModalClose, ModalFoot, TextField } from "../kit";
import { CODE } from "@/core/text/limits";
import { dialogStyles } from "../common/materialsStyles";

const HEX = /^#?[0-9a-f]{6}$/i;

/**
 * Add or change one of your own threads / beads on the Threads and Beads pages: the usual form dialog — a title with
 * ✕, labelled fields (required ones starred, errors under the field), the destructive action on the left of the
 * footer, Cancel and the main action on the right. Enter saves, Esc closes.
 *
 * Not the editor's own thread form (`ThreadForm`, in the key picker) — that one is a different thing.
 * Fields are rows of the form body, so more can be added there later.
 */
export function ThreadDialog({ kind, brands, seriesOf, initial, editing, onSave, onDelete, onDuplicate, onClose }: {
  kind: "thread" | "bead";
  brands: readonly string[];
  /** A brand's series to pick from (`seriesChoices`). */
  seriesOf: (brand: string) => readonly string[];
  initial: ThreadFields;
  /** Changing an existing one (Save, Delete…) rather than adding (Add). */
  editing: boolean;
  onSave: (f: ThreadFields) => void | Promise<void>;
  onDelete?: () => void;
  /** A new one like this: the same brand, name and colour, a code of its own. */
  onDuplicate?: () => void;
  onClose: () => void;
}) {
  const t = useTranslations("threadsPage");
  const f = useTranslations("threadForm");
  const label = useBrandLabel();
  const [v, set] = useState(initial);
  const [hex, setHex] = useState(initial.hex);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const first = useRef<HTMLInputElement>(null);

  useEffect(() => first.current?.focus(), []);

  // the organizer's name is reserved: it's a mode, not a brand to type
  const brandProblem = checkOwnColour({ brand: v.brand }, { reserved: [ORGANIZER, label(ORGANIZER)] });
  const errors = {
    brand: brandProblem === "noBrand" ? f("needBrand") : brandProblem === "reservedBrand" ? f("reservedBrand") : null,
    code: checkOwnColour({ code: v.code }) ? f("needCode") : null,
    hex: HEX.test(hex) ? null : t("needColour"),
  };
  const submit = async () => {
    setTried(true);
    if (errors.brand || errors.code || errors.hex) return;
    setBusy(true);
    await onSave({ brand: v.brand.trim(), code: v.code.trim(), name: v.name.trim(), hex: asHex(hex), series: v.series.trim() });
    setBusy(false);
  };
  const shown = HEX.test(hex) ? asHex(hex) : v.hex;
  const title = editing ? t("editTitle") : t(kind === "bead" ? "newBead" : "newThread");
  const err = (k: keyof typeof errors) => (tried ? errors[k] : null);

  return (
    <Modal
      narrow
      title={title}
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
                    value={HEX.test(hex) ? asHex(hex).toLowerCase() : "#000000"}
                    onChange={(e) => setHex(e.target.value.toUpperCase())}
                  />
                </label>
                <TextField id={ids.id} className={dialogStyles.hex} error={ids.invalid} aria-describedby={ids.describedBy} spellCheck={false} autoComplete="off" maxLength={7} value={hex} onChange={setHex}
                  onBlur={() => HEX.test(hex) && setHex(asHex(hex))} />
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
