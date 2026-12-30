"use client";

import { useLayoutEffect, useRef } from "react";
import { formatNumber } from "../kit";
import { showLandingLook } from "./look";
import type { Elements } from "./scene/layout";
import { LandingPage } from "./scene/page";

/** The page's elements by their `data-l`; what stands round a picture by its `data-scene`. */
function elements(root: HTMLElement): Elements {
  const all = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-l="${name}"]`)], one = (name: string) => all(name)[0]!;
  return {
    root, scroller: root.parentElement!, head: one("head"), brand: one("brand"), langs: one("langs"), words: one("words"), end: one("end"), foot: one("foot"),
    held: one("held") as HTMLCanvasElement, first: one("first") as HTMLCanvasElement, stills: one("stills"), thread: one("thread"), knob: one("knob"),
    texts: all("text"), blocks: all("block"), lines: all("line"), hosts: all("host"), counts: all("count"),
    around: [...root.querySelectorAll<HTMLElement>("[data-scene]")].map((el) => ({ scene: Number(el.dataset.scene), el })),
  };
}

/** Brings the landing to life: its words are there without it. */
export function LandingLive({ locale }: { locale: string }) {
  const here = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const root = here.current!.parentElement!;
    // after a change of language no script of the markup runs; before the pictures, which take the page's colours
    showLandingLook(root.parentElement!);
    const page = new LandingPage(elements(root), (n) => formatNumber(n, locale));
    page.start();
    return () => page.stop();
  }, [locale]);
  return <i ref={here} hidden />;
}
