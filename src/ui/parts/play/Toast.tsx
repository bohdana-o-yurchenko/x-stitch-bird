"use client";

import { Toast, ToastStack } from "../../kit";
import { definePlay, flag, number, Opener, text } from "./play";

export const ToastPlay = definePlay({
  knobs: { text: text("DMC 310: тепер 4 мотки"), action: text("Повернути"), bad: flag(), leaving: flag(), bottom: number(0, { max: 200, step: 8 }) },
  draw: ({ text, action, bad, leaving, bottom }) => (
    <Opener label="Показати">
      {(close) => (
        <ToastStack bottom={bottom || undefined}>
          <Toast bad={bad} leaving={leaving} action={action ? { label: action, onClick: close } : undefined} onClose={close}>{text}</Toast>
        </ToastStack>
      )}
    </Opener>
  ),
});
