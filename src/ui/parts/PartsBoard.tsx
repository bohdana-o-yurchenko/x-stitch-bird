"use client";

import { Fragment, memo, useEffect, useRef } from "react";
import parts from "../parts.json";
import { EXAMPLES } from "./examples";
import { LEVELS, ORDER } from "./groups";
import { Playground } from "./Playground";
import { usePosedStyles } from "./poses";
import s from "./parts.module.css";

const state = parts as Record<string, string>;
/** What isn't shown yet, by what it waits for. */
const waiting = Object.entries(Object.groupBy(Object.keys(state).filter((n) => !EXAMPLES[n]), (n) => state[n]!)).sort(([a], [b]) => a.localeCompare(b));

function Part({ name, play }: { name: string; play: boolean }) {
  const Example = EXAMPLES[name]!;
  return (
    <div data-part={name}>
      <section className={s.part} data-testid={`part-${name}`} aria-label={name}>
        <h2 className={s.title} aria-level={4}>{name} <span className={s.quiet}>{state[name]}</span></h2>
        <Example />
      </section>
      {play && <Playground name={name} />}
    </div>
  );
}

/**
 * The parts themselves: one, or all of them by level and group and the names of those that aren't here yet. Drawn again
 * only when asked for something else: not at every part the contents mark while one scrolls.
 */
export const PartsBoard = memo(function PartsBoard({ part, bare, play }: { part: string | null; bare: boolean; play: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  usePosedStyles();
  // the states are held from here on: the tests wait for it
  useEffect(() => box.current!.setAttribute("data-ready", ""), []);
  return (
    <div ref={box} data-testid="parts">
      {part
        ? ORDER.includes(part) && <Part name={part} play={play} />
        : LEVELS.map((level) => (
          <Fragment key={level.title}>
            {!bare && (
              <header className={s.levelHead}>
                <h2 className={s.level}>{level.title}</h2>
                <p className={s.line}>{level.line}</p>
              </header>
            )}
            {level.groups.map((g) => (
              <Fragment key={g.title}>
                {!bare && <h3 className={s.group}>{g.title}</h3>}
                {g.parts.map((name) => <Part key={name} name={name} play={play} />)}
              </Fragment>
            ))}
          </Fragment>
        ))}
      {!part && waiting.map(([what, names]) => (
        <section key={what} className={s.part}>
          <h2 className={s.title}>{what} <span className={s.quiet}>{names!.length}</span></h2>
          <p className={s.names}>{names!.join(" · ")}</p>
        </section>
      ))}
    </div>
  );
});
