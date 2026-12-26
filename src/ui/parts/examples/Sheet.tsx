"use client";

import { useState } from "react";
import { Modal } from "../../common/widgets";
import { Button, Field, TextField } from "../../kit";
import { Frame, SampleBoard } from "../StateBoard";

const close = () => {};
const name = <Field label="Назва"><TextField size="lg" value="Лелеки над озером" onChange={close} /></Field>;

function Live() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" onClick={() => setOpen(true)}>Відкрити</Button>
      {open && <Modal sheet title="Перейменувати дизайн" onClose={() => setOpen(false)} testId="live-sheet" buttons={[{ label: "Скасувати" }, { label: "Зберегти", primary: true }]}>{name}</Modal>}
    </>
  );
}

export function SheetExample() {
  const [copied, setCopied] = useState(0);
  const held = (title: string, sheet: React.ReactNode, height = 330) => ({ name: title, width: 412, draw: <Frame height={height} dim>{sheet}</Frame> });
  return (
    <SampleBoard items={[
      held("Sheet: ✕ takes the place of an answer that only closes", <Modal sheet title="Перейменувати дизайн" onClose={close} buttons={[{ label: "Скасувати" }, { label: "Зберегти", primary: true }]}>{name}</Modal>),
      held("Danger", <Modal sheet title="Видалити «Sampler 5»?" icon="trash" onClose={close} buttons={[{ label: "Скасувати" }, { label: "Видалити", danger: true, onClick: close }]}><p>Щоденник і фото зникнуть. Матеріали повернуться в запаси.</p></Modal>),
      held("Two ways on", <Modal sheet title="Про проєкт" icon="info" onClose={close} buttons={[{ label: "Назад", onClick: close }, { label: "Створити", primary: true, disabled: true }]}>{name}</Modal>),
      held("A code, which copies itself", <Modal sheet title="DMC 321 Red" titleCopy={{ code: "DMC 321", label: "Скопіювати DMC 321", onCopy: () => setCopied(copied + 1) }} onClose={close}><p>12 м, 2 мотки</p></Modal>, 220),
      { name: "Open it", draw: <Live /> },
    ]} />
  );
}
