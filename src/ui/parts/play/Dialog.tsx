"use client";

import { Modal } from "../../common/widgets";
import { Field, TextField, type ModalProps } from "../../kit";
import { choice, definePlay, flag, Opener, optionalIcon, some, text } from "./play";

type Width = "narrow" | "520" | "mid" | "wide" | "max" | "full";

export const DialogPlay = definePlay({
  knobs: {
    title: text("Перейменувати дизайн"),
    body: text("Щоденник і фото зникнуть. Матеріали повернуться в запаси."),
    size: choice<Width>({ narrow: 1, "520": 1, mid: 1, wide: 1, max: 1, full: 1 }, "520"),
    icon: optionalIcon("edit"),
    tone: choice<NonNullable<ModalProps["tone"]> | "none">({ none: 1, warn: 1, bad: 1 }, "none"),
    answers: choice<"none" | "close" | "save" | "delete">({ none: 1, close: 1, save: 1, delete: 1 }, "save"),
    note: text(),
    help: flag(),
    field: flag(true),
    sheet: flag(),
    still: flag(),
    locked: flag(),
    hideTitle: flag(),
    copyCode: flag(),
  },
  draw: ({ title, body, size, icon, tone, answers, note, help, field, copyCode, ...v }) => (
    <Opener>
      {(close) => (
        <Modal {...v} {...(size === "520" ? {} : { [size]: true })} title={title} icon={some(icon)} tone={some(tone)} note={note || undefined} help={help ? "projects#new-project" : undefined}
          titleCopy={copyCode ? { code: "DMC 321", label: "Копіювати код", onCopy: () => {} } : undefined} onClose={close}
          buttons={answers === "none" ? undefined
            : answers === "close" ? [{ label: "Зрозуміло" }]
              : [{ label: "Скасувати" }, answers === "save" ? { label: "Зберегти", primary: true, onClick: () => new Promise((done) => setTimeout(done, 600)) } : { label: "Видалити", danger: true }]}>
          {body && <p>{body}</p>}
          {field && <Field label="Назва"><TextField value={title} onChange={() => {}} /></Field>}
        </Modal>
      )}
    </Opener>
  ),
});
