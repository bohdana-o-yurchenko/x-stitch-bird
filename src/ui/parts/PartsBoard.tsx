"use client";

import { useEffect, useRef } from "react";
import parts from "../parts.json";
import { Answers } from "./Answers";
import { EXAMPLES } from "./examples";
import { Playground } from "./Playground";
import { usePosedStyles } from "./poses";
import s from "./parts.module.css";

/** One part: with `play` its playground first; then all its states (alone: the tests' pictures). */
export function PartsBoard({ part, play }: { part: string; play: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const Example = EXAMPLES[part]!;
  usePosedStyles();
  // the states are held from here on: the tests wait for it
  useEffect(() => box.current!.setAttribute("data-ready", ""), []);
  const name = <>{part} <span className={s.quiet}>{(parts as Record<string, string>)[part]}</span></>;
  const states = (
    <section className={s.part} data-testid={`part-${part}`} aria-label={part}>
      {play ? <h3 className={s.title}>Every state <span className={s.quiet}>Hover, focus and the like are held still, to look at</span></h3> : <h2 className={s.title} aria-level={4}>{name}</h2>}
      <Example />
    </section>
  );
  return (
    <div ref={box} data-testid="parts">
      {play ? <Answers key={part}><h2 className={s.partName}>{name}</h2><Playground name={part} />{states}</Answers> : states}
    </div>
  );
}
