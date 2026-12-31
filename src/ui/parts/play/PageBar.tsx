"use client";

import { useState } from "react";
import { PageBar } from "../../common/PageBar";
import { Button, IconButton } from "../../kit";
import { choice, definePlay, flag, number, text, width } from "./play";

const PAGES = ["Проєкти", "Статистика", "Муліне", "Бісер", "Тканини", "Стібки"];

function Bar({ heading, pages, current, both, link, waits, signIn }: { heading: string; pages: number; current: number; both: boolean; link: boolean; waits: boolean; signIn: boolean }) {
  const [now, setNow] = useState<"design" | "stitch">("stitch");
  return (
    <PageBar heading={heading || undefined} link={link} role={both ? { now, onSwitch: () => setNow(now === "stitch" ? "design" : "stitch") } : undefined}
      pages={PAGES.slice(0, pages).map((label, i) => ({ id: label, href: "/dev/parts", label, current: i === current - 1 }))}>
      {waits && <Button icon="offline">очікує 3</Button>}
      <IconButton icon="cloud" variant="quiet" label="Синхронізовано" />
      <IconButton icon="menu" label="Меню" />
      {signIn && <Button>Увійти</Button>}
    </PageBar>
  );
}

export const PageBarPlay = definePlay({
  knobs: {
    heading: text("Проєкти"),
    pages: number(5, { min: 1, max: 6 }),
    current: choice<"1" | "2" | "3" | "4" | "5" | "6">({ "1": 1, "2": 1, "3": 1, "4": 1, "5": 1, "6": 1 }, "1"),
    both: flag(true),
    link: flag(true),
    waits: flag(),
    signIn: flag(),
    width: width(1000),
  },
  // the bar lays itself out by the window: in a narrow box it scrolls rather than overlaps
  draw: ({ current, ...v }) => <div style={{ minWidth: 960 }}><Bar {...v} current={Number(current)} /></div>,
});
