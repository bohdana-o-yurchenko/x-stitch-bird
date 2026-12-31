"use client";

import { useState, type ReactNode } from "react";
import { Button } from "../kit";
import { Modal } from "./widgets";
import s from "./filtersButton.module.css";

/** Under 920 px the left panel of a list is behind this button of the list's, which says what is chosen in it (`chosen`). */
export function FiltersButton({ label, chosen, children }: { label: string; chosen: string | null; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className={s.button} icon="filter" aria-label={chosen ? `${label}: ${chosen}` : label} testId="materials-filters" onClick={() => setOpen(true)}>{chosen ?? label}</Button>
      {open && <Modal sheet narrow icon="filter" title={label} onClose={() => setOpen(false)}>{children}</Modal>}
    </>
  );
}
