"use client";

import { useLayoutEffect, useState } from "react";
import { COLOURS, lookColour, lookShade, SHADES } from "@/core/looks";
import { Tooltips } from "../common/Tooltips";
import { Select, Tabs } from "../kit";
import { applyLook, savedLook } from "../theme/appTheme";
import { Contents } from "./Contents";
import { ORDER } from "./groups";
import { PartsBoard } from "./PartsBoard";
import s from "./parts.module.css";
import { useContents } from "./useContents";
import { viewAddress, type PartsView } from "./view";

/**
 * /dev/parts: every shared part in all its states, in the ten looks, for the laptop and for touch (redesign-build-plan.md
 * 3.3). Only in development and tests, so its few words aren't translated. Touch is the same page in a frame as wide as
 * a phone: the parts ask the window what device it is, as they do in the app.
 */
export function PartsPage(first: PartsView) {
  const [view, setView] = useState<PartsView>(first);
  const { look, touch, part, bare, play } = view;
  // shown, not chosen: the look the app remembers stays, and comes back when the page is left
  useLayoutEffect(() => {
    applyLook(look);
    return () => applyLook(savedLook());
  }, [look]);
  const change = (some: Partial<PartsView>) => {
    const next = { ...view, ...some };
    setView(next);
    window.history.replaceState(null, "", viewAddress(next));
  };
  const { bar, frame, barHeight, current, jump } = useContents({ touch, part, look, showAll: () => change({ part: null }) });
  if (bare) return <main className={s.page}><PartsBoard part={part} bare play={play} /><Tooltips /></main>;
  const phone = viewAddress({ ...view, touch: false, bare: true, play: true });
  return (
    <main className={s.page} style={{ "--bar": `${barHeight}px` } as React.CSSProperties}>
      <header ref={bar} className={s.bar}>
        <h1 className={s.title}>Parts</h1>
        <Tabs label="Light or dark" testId="parts-shade" value={lookShade(look)} options={SHADES.map((v) => ({ value: v, label: v }))} onChange={(v) => change({ look: `${lookColour(look)}-${v}` })} />
        <Tabs label="Colour" testId="parts-colour" value={lookColour(look)} options={COLOURS.map((v) => ({ value: v, label: v }))} onChange={(v) => change({ look: `${v}-${lookShade(look)}` })} />
        <Tabs label="Device" testId="parts-device" value={touch} options={[{ value: false, label: "laptop" }, { value: true, label: "touch" }]} onChange={(v) => change({ touch: v })} />
        <Select label="Part" testId="parts-one" value={part ?? ""} options={[{ value: "", label: "All parts" }, ...ORDER.map((n) => ({ value: n, label: n }))]} onChange={(v) => change({ part: v || null })} />
      </header>
      <div className={s.layout}>
        <Contents current={current} onPick={jump} />
        <div className={s.main}>
          {touch ? <iframe ref={frame} key={phone} className={s.phone} title="Touch" src={phone} data-testid="parts-touch" /> : <PartsBoard part={part} bare={false} play />}
        </div>
      </div>
      <Tooltips />
    </main>
  );
}
