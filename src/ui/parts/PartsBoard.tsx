"use client";

import { useEffect, useRef } from "react";
import parts from "../parts.json";
import { EXAMPLES } from "./examples";
import { usePosedStyles } from "./poses";
import s from "./parts.module.css";

const state = parts as Record<string, string>;
/** What isn't shown yet, by what it waits for. */
const waiting = Object.entries(Object.groupBy(Object.keys(state).filter((n) => !EXAMPLES[n]), (n) => state[n]!)).sort(([a], [b]) => a.localeCompare(b));

/** The parts themselves: one, or all of them and the names of those that aren't here yet. */
export function PartsBoard({ part }: { part: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  usePosedStyles();
  // the states are held from here on: the tests wait for it
  useEffect(() => box.current!.setAttribute("data-ready", ""), []);
  return (
    <div ref={box} data-testid="parts">
      {Object.entries(EXAMPLES).filter(([name]) => !part || name === part).map(([name, Example]) => (
        <section key={name} className={s.part} data-testid={`part-${name}`} aria-label={name}>
          <h2 className={s.title}>{name} <span className={s.quiet}>{state[name]}</span></h2>
          <Example />
        </section>
      ))}
      {!part && waiting.map(([what, names]) => (
        <section key={what} className={s.part}>
          <h2 className={s.title}>{what} <span className={s.quiet}>{names!.length}</span></h2>
          <p className={s.names}>{names!.join(" · ")}</p>
        </section>
      ))}
    </div>
  );
}
