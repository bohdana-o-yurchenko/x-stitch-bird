"use client";

import { Modal } from "../../common/widgets";
import { Field, TextField, type ModalProps } from "../../kit";
import { choice, definePlay, flag, Opener, optionalIcon, some, text } from "./play";

export const SheetPlay = definePlay({
  knobs: {
    title: text("Перейменувати дизайн"),
    body: text("Щоденник і фото зникнуть."),
    icon: optionalIcon(),
    tone: choice<NonNullable<ModalProps["tone"]> | "none">({ none: 1, warn: 1, bad: 1 }, "none"),
    answers: choice<"none" | "close" | "save" | "delete">({ none: 1, close: 1, save: 1, delete: 1 }, "save"),
    field: flag(true),
    still: flag(),
    locked: flag(),
    hideTitle: flag(),
    copyCode: flag(),
  },
  draw: ({ title, body, icon, tone, answers, field, copyCode, ...v }) => (
    <Opener>
      {(close) => (
        <Modal {...v} sheet title={title} icon={some(icon)} tone={some(tone)} titleCopy={copyCode ? { code: "DMC 321", label: "Копіювати код", onCopy: () => {} } : undefined} onClose={close}
          buttons={answers === "none" ? undefined
            : answers === "close" ? [{ label: "Зрозуміло" }]
              : [{ label: "Скасувати" }, answers === "save" ? { label: "Зберегти", primary: true } : { label: "Видалити", danger: true }]}>
          {body && <p>{body}</p>}
          {field && <Field label="Назва"><TextField size="lg" value={title} onChange={() => {}} /></Field>}
        </Modal>
      )}
    </Opener>
  ),
});
