"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import parts from "../parts.json";
import { SearchField } from "../kit";
import { LEVELS, ORDER } from "./groups";
import s from "./parts.module.css";

/** Built by a lane later: nothing to open yet. */
const LATER = Object.keys(parts).filter((n) => !ORDER.includes(n));

/** The levels with only what is searched for: by a part's name or its group's. */
function found(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return LEVELS;
  return LEVELS.map((l) => ({
    ...l,
    groups: l.groups.map((g) => ({ ...g, parts: g.title.toLowerCase().includes(q) ? g.parts : g.parts.filter((n) => n.toLowerCase().includes(q)) })).filter((g) => g.parts.length),
  })).filter((l) => l.groups.length);
}

/** Every part as a link, by level and group; the open one is marked. "/" goes to the search, ↑ ↓ to the part before and after, Enter to the first found. */
export function Contents({ current, onPick }: { current: string; onPick: (name: string) => void }) {
  const list = useRef<HTMLDivElement>(null), search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const levels = found(query), names = levels.flatMap((l) => l.groups.flatMap((g) => g.parts));
  // the marked link stays in sight: only the column scrolls, never the page
  useEffect(() => {
    const box = list.current!, link = box.querySelector<HTMLElement>("[aria-current]");
    if (!link) return;
    if (box.contains(document.activeElement)) link.focus({ preventScroll: true });
    const b = box.getBoundingClientRect(), l = link.getBoundingClientRect();
    if (l.top < b.top) box.scrollTop -= b.top - l.top;
    else if (l.bottom > b.bottom) box.scrollTop += l.bottom - b.bottom;
  }, [current]);
  useEffect(() => {
    const slash = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest?.("input, textarea, [contenteditable]")) return;
      e.preventDefault();
      search.current?.focus();
    };
    window.addEventListener("keydown", slash);
    return () => window.removeEventListener("keydown", slash);
  }, []);
  const onKey = (e: KeyboardEvent) => {
    const at = names.indexOf(current), typing = e.target === search.current;
    const next = e.key === "ArrowDown" ? names[at + 1] : e.key === "ArrowUp" ? names[at - 1] : e.key === "Enter" && typing ? names[0] : undefined;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") e.preventDefault();
    if (next) onPick(next);
  };
  return (
    <nav className={s.contents} aria-label="Contents" data-testid="parts-contents" onKeyDown={onKey}>
      <h1 className={s.title}>Parts</h1>
      <SearchField ref={search} label="Search parts" title="A part or a group (/)" clearLabel="Clear" value={query} onChange={setQuery} testId="parts-search" />
      <div ref={list} className={s.toc}>
        {levels.map((level) => (
          <div key={level.title}>
            <p className={s.tocLevel} title={level.line}>{level.title}</p>
            {level.groups.map((g) => (
              <div key={g.title}>
                <p className={s.tocGroup}>{g.title}</p>
                <ul className={s.tocList}>
                  {g.parts.map((name) => (
                    <li key={name}>
                      <a className={s.tocLink} href={`?part=${name}`} aria-current={name === current || undefined} onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                        e.preventDefault();
                        onPick(name);
                      }}>{name}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ))}
        {!names.length && <p className={s.quiet}>Nothing found</p>}
        {!query && <p className={s.tocGroup}>Not built yet: {LATER.join(", ")}</p>}
      </div>
    </nav>
  );
}
