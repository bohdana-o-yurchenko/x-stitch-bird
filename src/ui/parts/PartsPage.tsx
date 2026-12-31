"use client";

import { useLayoutEffect, useState } from "react";
import { COLOURS, lookColour, lookShade, SHADES } from "@/core/looks";
import { Tooltips } from "../common/Tooltips";
import { Select, Tabs } from "../kit";
import { applyLook, savedLook } from "../theme/appTheme";
import { Contents } from "./Contents";
import { ORDER } from "./groups";
import { PartsBoard } from "./PartsBoard";
import { PhoneFrame, useFramedView } from "./PhoneFrame";
import s from "./parts.module.css";
import { viewAddress, type PartsView } from "./view";

/**
 * /dev/parts: the shared parts, one at a time: its playground, then all its states, in the ten looks, for the laptop and
 * for touch (redesign-build-plan.md 3.3). Never all at once: 25 000 elements made every press wait. Only in development
 * and tests, so its few words aren't translated. Touch is the same page in a frame as wide as a phone: the parts ask the
 * window what device it is, as they do in the app.
 */
export function PartsPage(first: PartsView) {
  const [view, setView] = useState<PartsView>(first);
  const { look, touch, part, bare, play } = view;
  // shown, not chosen: the look the app remembers stays, and comes back when the page is left
  useLayoutEffect(() => {
    applyLook(look);
    return () => applyLook(savedLook());
  }, [look]);
  useFramedView(bare, setView);
  const change = (some: Partial<PartsView>) => {
    const next = { ...view, ...some };
    setView(next);
    window.history.replaceState(null, "", viewAddress(next));
  };
  const open = (name: string) => {
    if (name !== part) change({ part: name });
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  if (bare) return <main className={s.page}><PartsBoard part={part} play={play} /><Tooltips /></main>;
  return (
    <main className={`${s.page} ${s.layout}`}>
      <Contents current={part} onPick={open} />
      <div className={s.main}>
        <header className={s.bar}>
          <Select className={s.narrow} label="Part" testId="parts-one" value={part} options={ORDER.map((n) => ({ value: n, label: n }))} onChange={open} />
          <Tabs label="Light or dark" testId="parts-shade" value={lookShade(look)} options={SHADES.map((v) => ({ value: v, label: v }))} onChange={(v) => change({ look: `${lookColour(look)}-${v}` })} />
          <Tabs label="Colour" testId="parts-colour" value={lookColour(look)} options={COLOURS.map((v) => ({ value: v, label: v }))} onChange={(v) => change({ look: `${v}-${lookShade(look)}` })} />
          <Tabs label="Device" testId="parts-device" value={touch} options={[{ value: false, label: "laptop" }, { value: true, label: "touch" }]} onChange={(v) => change({ touch: v })} />
        </header>
        {touch ? <PhoneFrame view={view} /> : <PartsBoard part={part} play />}
      </div>
      <Tooltips />
    </main>
  );
}
