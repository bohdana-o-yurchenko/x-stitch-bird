"use client";

import { useEffect, useState } from "react";
import { PageBar, type BarPage } from "../../common/PageBar";
import { Button, IconButton } from "../../kit";
import { SampleBoard } from "../StateBoard";

const go = () => {};
const STITCH = ["Проєкти", "Статистика", "Муліне", "Бісер", "Тканини"], DESIGN = ["Дизайни", "Муліне", "Бісер", "Тканини", "Стібки", "Перевірка застосунку"];
const pages = (names: string[], current: number): BarPage[] => names.map((label, i) => ({ id: `${label}`, href: "/dev/parts", label, current: i === current }));
const end = <><IconButton icon="cloud" variant="quiet" label="Синхронізовано" onClick={go} /><IconButton icon="menu" label="Меню" onClick={go} /></>;

function Live() {
  const [now, setNow] = useState<"design" | "stitch">("stitch");
  // the roll itself goes by the <html>'s marks, as in the app
  useEffect(() => {
    const marks = document.documentElement.dataset;
    Object.assign(marks, { mode: now, modes: "both" });
    return () => {
      delete marks.mode;
      delete marks.modes;
    };
  }, [now]);
  const flip = () => setNow(now === "stitch" ? "design" : "stitch");
  return <div data-testid="live-bar"><PageBar heading="Проєкти" link role={{ now, onSwitch: flip }} pages={pages(now === "stitch" ? STITCH : DESIGN, 0)}>{end}</PageBar></div>;
}

export function PageBarExample() {
  return (
    <SampleBoard items={[
      { name: "With both roles, ⇅ changes the pages", width: 1440, draw: <Live /> },
      { name: "A designer", width: 1440, draw: <PageBar link pages={pages(DESIGN, 1)}>{end}</PageBar> },
      { name: "Something waits", width: 1440, draw: <PageBar link pages={pages(STITCH, 2)}><Button icon="offline">очікує 3</Button>{end}</PageBar> },
      { name: "Signed out", width: 1440, draw: <PageBar link={false} pages={pages(["Стібки", "Перевірка застосунку"], 0)}>{end}<Button>Увійти</Button></PageBar> },
    ]} />
  );
}
