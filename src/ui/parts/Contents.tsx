"use client";

import { useEffect, useRef } from "react";
import { LEVELS } from "./groups";
import s from "./parts.module.css";

/** Every part as a link, by level and group; the one in view is marked. */
export function Contents({ current, onPick }: { current: string | null; onPick: (name: string) => void }) {
  const box = useRef<HTMLElement>(null);
  // the marked link stays in sight: only the column scrolls, never the page
  useEffect(() => {
    const nav = box.current!, link = nav.querySelector<HTMLElement>("[aria-current]");
    if (!link) return;
    const n = nav.getBoundingClientRect(), l = link.getBoundingClientRect();
    if (l.top < n.top) nav.scrollTop -= n.top - l.top;
    else if (l.bottom > n.bottom) nav.scrollTop += l.bottom - n.bottom;
  }, [current]);
  return (
    <nav ref={box} className={s.contents} aria-label="Contents" data-testid="parts-contents">
      {LEVELS.map((level) => (
        <div key={level.title}>
          <p className={s.tocLevel}>{level.title}</p>
          {level.groups.map((g) => (
            <div key={g.title}>
              <p className={s.tocGroup}>{g.title}</p>
              <ul className={s.tocList}>
                {g.parts.map((name) => (
                  <li key={name}>
                    <a className={s.tocLink} href={`#${name}`} aria-current={name === current || undefined} onClick={(e) => { e.preventDefault(); onPick(name); }}>{name}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
    </nav>
  );
}
