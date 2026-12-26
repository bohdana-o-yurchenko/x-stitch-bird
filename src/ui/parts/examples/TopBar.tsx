"use client";

import { useRef, useState } from "react";
import { BottomNav, IconButton, MoreMenu, PullToRefresh, TopBar, useScrollAway } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import type { Pose } from "../poses";
import { Posed, SampleBoard } from "../StateBoard";

const go = () => {};
const sync = <IconButton icon="cloud" variant="quiet" label="Синхронізовано" size="lg" />;
const add = (label: string) => <IconButton icon="plus" variant="filled" label={label} size="lg" />;
const more = <MoreMenu label="Що ще можна зробити" of="Лелеки над озером" items={[{ label: "У фокус", icon: "star", onClick: go }, "-", { label: "Видалити…", icon: "trash", danger: true, onClick: go }]} />;
const back = { label: "Назад", onBack: go };

const VIEWS = ["Галерея", "Запаси", "Замовлення"];
function Views({ pose = [], testId }: { pose?: readonly Pose[]; testId?: string }) {
  const [at, setAt] = useState("Запаси");
  return <Posed as={pose} on="h1 button"><TopBar title={at} testId={testId} trailing={sync} action={add("Додати")} views={{ label: "Що показати", items: VIEWS.map((v) => ({ label: v, checked: v === at, onClick: () => setAt(v) })) }} /></Posed>;
}

/** Read down, the bars are out of the way; at the top, pulled down, it syncs. */
function Page() {
  const scroller = useRef<HTMLDivElement>(null);
  const away = useScrollAway(scroller);
  const [times, setTimes] = useState(0);
  return (
    <div style={{ position: "relative", height: 420, overflow: "clip" }} data-testid="live-page">
      <div ref={scroller} style={{ height: "100%", overflowY: "auto", padding: "56px 0 64px" }} data-testid="live-scroller">
        <PullToRefresh label="Синхронізація…" testId="live-pull" onRefresh={async () => setTimes((n) => n + 1)}>
          <div style={{ padding: "0 16px" }}>
            <p>Синхронізовано: <output data-testid="live-pulled">{times}</output></p>
            {Array.from({ length: 24 }, (_, i) => <p key={i} style={{ height: 32 }}>Проєкт {i + 1}</p>)}
          </div>
        </PullToRefresh>
      </div>
      <div style={{ position: "absolute", inset: "0 0 auto", background: "var(--bg)" }}><TopBar title="Проєкти" hidden={away} trailing={sync} action={add("Новий проєкт")} testId="live-top" /></div>
      <div style={{ position: "absolute", inset: "auto 0 0" }}><BottomNav label="Розділи" hidden={away} current="projects" onGo={go} testId="live-bottom" wide={false} places={[{ id: "projects", label: "Проєкти", icon: "hoop", href: "#projects" }, { id: "me", label: "Я", icon: "me", href: "#me" }]} /></div>
    </div>
  );
}

/** The board TopBar-states, and on touch a page under the bars: scrolled down they go, pulled down it syncs. */
export function TopBarExample() {
  const touch = useFormFactor() !== "laptop";
  return (
    <SampleBoard items={[
      { name: "A main page", width: 412, draw: <TopBar title="Проєкти" trailing={sync} action={add("Новий проєкт")} testId="top-main" /> },
      { name: "No action of its own", width: 412, draw: <TopBar title="Я" trailing={sync} testId="top-plain" /> },
      { name: "The title changes the view (stash on a phone)", width: 412, draw: <Views testId="top-views" /> },
      { name: "Hovered", width: 412, draw: <Views pose={["hover"]} /> },
      { name: "Focus", width: 412, draw: <Views pose={["focus"]} /> },
      { name: "A page above it", width: 412, draw: <TopBar title="Лелеки над озером" back={back} action={more} testId="top-pushed" /> },
      { name: "A long name is cut here only", width: 412, draw: <TopBar title="Дуже довга назва вишивки — лелеки над озером" back={back} action={more} testId="top-long" /> },
      ...(touch ? [{ name: "Scrolled down the bars go away; pulled down at the top it syncs", width: 412, draw: <Page /> }] : []),
    ]} />
  );
}
