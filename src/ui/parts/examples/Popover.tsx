"use client";

import { useRef, useState } from "react";
import { Button, Popover, Stepper } from "../../kit";
import { Frame, SampleBoard } from "../StateBoard";

const close = () => {};

function Held({ children }: { children: React.ReactNode }) {
  const anchor = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={anchor} style={{ height: 1 }} />
      <Popover anchor={anchor} open onClose={close} label="Ще для DMC 310" titled><div style={{ width: 260 }}>{children}</div></Popover>
    </>
  );
}

/** One that opens: where the focus goes, Esc, a press outside. */
function Live() {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(2);
  return (
    <>
      <Button ref={anchor} caret aria-expanded={open} onClick={() => setOpen(!open)}>Скільки</Button>
      <Popover anchor={anchor} open={open} onClose={() => setOpen(false)} label="Скільки купити" testId="live-pop"><Stepper label="Скільки" labels={{ dec: "Менше", inc: "Більше" }} value={n} onStep={(d) => setN(n + d)} /></Popover>
    </>
  );
}

export function PopoverExample() {
  const [n, setN] = useState(2);
  return (
    <SampleBoard items={[
      { name: "A few words", width: 300, draw: <Frame height={170}><Held><p style={{ margin: 0, color: "var(--muted)" }}>Сюди йде те, що належить одній кнопці.</p></Held></Frame> },
      { name: "With controls", width: 300, draw: <Frame height={170}><Held><Stepper label="Скільки" labels={{ dec: "Менше", inc: "Більше" }} value={n} onStep={(d) => setN(n + d)} /></Held></Frame> },
      { name: "Open it", draw: <Live /> },
    ]} />
  );
}
