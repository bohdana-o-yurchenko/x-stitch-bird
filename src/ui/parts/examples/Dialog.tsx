"use client";

import { useState } from "react";
import { Modal } from "../../common/widgets";
import { Button, Choices, Field, Menu, TextField } from "../../kit";
import { Frame, SampleBoard } from "../StateBoard";

const close = () => {};
const name = (disabled = false) => <Field label="Назва"><TextField value="Лелеки над озером" onChange={close} disabled={disabled} /></Field>;
const answers = [{ label: "Скасувати" }, { label: "Зберегти", primary: true }];
const gone = "Щоденник і фото зникнуть. Матеріали повернуться в запаси.";
const starts = [
  { key: "a", icon: "grid", title: "З моїх дизайнів", hint: "Дизайн, створений чи перенабраний тут: його кольори й кількості пораховано.", onClick: close },
  { key: "b", icon: "file", title: "З файлу дизайну", hint: ".xbird, .oxs чи .xsd: кольори й хрестики порахуються.", onClick: close },
] as const;

/** One that opens: the focus, Tab, Esc with a menu over it, an answer that takes time and fails once. */
function Live() {
  const [open, setOpen] = useState(false), [tries, setTries] = useState(0);
  const save = () => new Promise<boolean>((done) => setTimeout(() => { setTries((n) => n + 1); done(tries > 0); }, 400));
  return (
    <>
      <Button onClick={() => { setTries(0); setOpen(true); }}>Відкрити</Button>
      {open && (
        <Modal title="Перейменувати дизайн" icon="edit" onClose={() => setOpen(false)} testId="live-dialog" buttons={[{ label: "Скасувати" }, { label: "Зберегти", primary: true, onClick: save }]}>
          {name()}
          <Menu label="Порядок" testId="dialog-menu" items={[{ label: "За номером", onClick: close }, { label: "За назвою", onClick: close }]} />
        </Modal>
      )}
    </>
  );
}

export function DialogExample() {
  const held = (title: string, height: number, width: number, dialog: React.ReactNode) => ({ name: title, width, draw: <Frame height={height} dim>{dialog}</Frame> });
  return (
    <SampleBoard items={[
      held("520: one question", 280, 580, <Modal title="Перейменувати дизайн" onClose={close} buttons={answers}>{name()}</Modal>),
      held("With a sign, a choice in it", 400, 580, <Modal title="Новий проєкт" icon="plus" help="projects#new-project" onClose={close} buttons={[{ label: "Скасувати" }]}><Choices label="Новий проєкт" items={[...starts]} /></Modal>),
      held("400: danger", 280, 460, <Modal narrow title="Видалити «Sampler 5»?" icon="trash" help="projects#project-menu" onClose={close} buttons={[{ label: "Скасувати" }, { label: "Видалити", danger: true, onClick: close }]}><p>{gone}</p></Modal>),
      held("No room", 280, 460, <Modal narrow title="Немає місця" icon="cloud" tone="warn" onClose={close} buttons={[{ label: "Зрозуміло" }, { label: "До дизайнів", primary: true, onClick: close }]}><p>Зайнято 150 з 150 МБ, а фото важить 4 МБ. Видаліть щось із дизайнів.</p></Modal>),
      held("Needs an answer: no ✕", 280, 460, <Modal narrow still title="У іншій вкладці відкрита нова версія" icon="window" tone="warn" onClose={close} buttons={[{ label: "Перезавантажити", primary: true, onClick: close }]}><p>Перезавантажте цю, щоб працювати далі.</p></Modal>),
      held("820: a line over the answers, a note beside them", 300, 880, <Modal wide title="Замість DMC 321" icon="replace" note="Вишивати Anchor 9046 — 16 м у запасі" onClose={close} buttons={[{ label: "Скасувати" }, { label: "Взяти Anchor 9046", primary: true, onClick: close }]}>{name()}</Modal>),
      { name: "Open it", draw: <Live /> },
    ]} />
  );
}
