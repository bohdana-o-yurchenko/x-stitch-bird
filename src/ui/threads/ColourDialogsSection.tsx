"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { seriesChoices } from "@/core/catalog/colourInfo";
import { formSeries } from "@/core/catalog/ownColour";
import { NAME } from "@/core/text/limits";
import { BrandField } from "../common/BrandField";
import { Modal } from "../common/widgets";
import { Field } from "../kit";
import { ThreadDialog } from "./ThreadDialog";
import type { InventoryList } from "./useInventoryList";
import type { InventoryEdits } from "./useOwnColourEdits";

/** The dialogs of one's own colours and brands: the colour's form, renaming a brand. */
export function ColourDialogsSection({ list, edits }: { list: InventoryList; edits: InventoryEdits }) {
  const { mine } = list;
  const { editing, setEditing, brandAction, setBrandAction, brandChoices, save, remove, renameBrand } = edits;
  return (
    <>
      {editing && (
        <ThreadDialog
          kind={editing.kind}
          brands={brandChoices(editing.kind)}
          seriesOf={(b) => seriesChoices(editing.kind, b, mine)}
          key={editing.thread?.id ?? (editing.copyOf ? `copy:${editing.copyOf.id}` : "new")}
          initial={editing.thread ? { brand: editing.thread.brand, code: editing.thread.code, name: editing.thread.name === editing.thread.code ? "" : editing.thread.name, hex: editing.thread.hex, series: formSeries(editing.thread.series) }
            : editing.copyOf ? { brand: editing.copyOf.brand, code: "", name: editing.copyOf.name === editing.copyOf.code ? "" : editing.copyOf.name, hex: editing.copyOf.hex, series: formSeries(editing.copyOf.series) }
            : { brand: editing.brand ?? "", code: "", name: "", hex: "#7A9CC6", series: editing.series ?? "" }}
          editing={!!editing.thread}
          onSave={(f) => save(f)}
          onDelete={editing.thread ? () => {
            void remove(editing.thread!);
            setEditing(null);
          } : undefined}
          onDuplicate={editing.thread ? () => setEditing({ kind: editing.kind, copyOf: editing.thread }) : undefined}
          onClose={() => setEditing(null)}
        />
      )}
      {brandAction?.kind === "rename" && <RenameBrand from={brandAction.brand} brands={brandChoices(mine.find((c) => c.brand === brandAction.brand)?.kind ?? "thread")} onClose={() => setBrandAction(null)} onRename={(to) => renameBrand(brandAction.brand, to)} />}
    </>
  );
}

function RenameBrand({ from, brands, onClose, onRename }: { from: string; brands: readonly string[]; onClose: () => void; onRename: (to: string) => Promise<void> }) {
  const t = useTranslations("threadsPage");
  const [name, setName] = useState(from);
  return (
    <Modal icon="edit" testId="rename-brand" title={t("renameBrand", { brand: from })} onClose={onClose} buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: () => onRename(name) }]}>
      <Field label={t("brandName")} hint={t("renameBody")}>
        <BrandField what="rename" testId="rename-brand-name" autoFocus maxLength={NAME} value={name} onChange={setName} brands={brands} />
      </Field>
    </Modal>
  );
}
