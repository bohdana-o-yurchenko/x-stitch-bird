import type { ReactNode } from "react";
import { Icon } from "../kit";
import s from "./device.module.css";

/** A phone by what it calls itself ("iPhone, Safari"), else a larger one: a computer, an iPad. */
const signOf = (label: string) => (/^(iPhone|Android)\b/.test(label) ? "phone" : "device");

/**
 * One device: its sign in a round, its name, a quiet line under it (what it calls itself, when it synced); at its end a word
 * or a button. `heading`: this one's own ("This device") — its sign goes by the line.
 */
export function DeviceRow({ name, note, end, heading, testId }: { name: string; note?: string; end?: ReactNode; heading?: boolean; testId?: string }) {
  const Name = heading ? "h3" : "span";
  return (
    <div className={s.row} data-testid={testId}>
      <span className={s.sign} aria-hidden><Icon name={signOf(heading && note ? note : name)} /></span>
      <span className={s.words}>
        <Name className={s.name}>{name}</Name>
        {note && <span className={s.note}>{note}</span>}
      </span>
      {end}
    </div>
  );
}
