"use client";

import { useRef, useState } from "react";
import { Button, Popover, Stepper } from "../../kit";
import { definePlay, flag, text } from "./play";

function Open({ label, titled, body, controls }: { label: string; titled: boolean; body: string; controls: boolean }) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false), [n, setN] = useState(2);
  return (
    <>
      <Button ref={anchor} caret aria-expanded={open} onClick={() => setOpen(!open)}>Відкрити</Button>
      <Popover anchor={anchor} open={open} onClose={() => setOpen(false)} label={label} titled={titled}>
        <div style={{ width: 260 }}>
          <p style={{ marginTop: 0 }}>{body}</p>
          {controls && <Stepper label="Скільки" labels={{ dec: "Менше", inc: "Більше" }} value={n} onStep={(d) => setN(n + d)} />}
        </div>
      </Popover>
    </>
  );
}

export const PopoverPlay = definePlay({
  knobs: { label: text("Ще для DMC 310"), titled: flag(true), body: text("Сюди йде те, що належить одній кнопці."), controls: flag(true) },
  draw: (v) => <Open {...v} />,
});
