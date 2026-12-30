"use client";

import { useState } from "react";
import { ProjectLine } from "../../common/ProjectLine";
import { Tile, Tiles } from "../../common/Tiles";
import { MoreMenu } from "../../kit";
import type { Pose } from "../poses";
import { NIGHT, PICTURE } from "../samples";
import { Posed, SampleBoard } from "../StateBoard";

const S = "120 × 160, 24 кольори";
const held = (as: Pose[], title = "Лелеки над озером", src = PICTURE) => <Posed as={as} on="a"><Tile href="/patterns" src={src} title={title} label={`Відкрити «${title}»`} sub={S} /></Posed>;
const more = <MoreMenu label="Дії з дизайном" of="Лелеки над озером" items={[{ label: "Відкрити", icon: "link", onClick: () => {} }]} />;

/** Pressed, it is chosen. */
function Choice() {
  const [picked, setPicked] = useState("storks");
  return (
    <Tiles>
      {[["storks", "Лелеки над озером", PICTURE], ["owl", "Зимова сова", NIGHT]].map(([id, title, src]) => <Tile key={id} onPick={() => setPicked(id!)} picked={picked === id} src={src} title={title!} label={title!} sub="із запасів 20 з 24" testId={`pick-${id}`} />)}
    </Tiles>
  );
}

export function TileExample() {
  return (
    <SampleBoard items={[
      { name: "Normal", width: 176, draw: <Tile href="/patterns" src={PICTURE} title="Лелеки над озером" label="Відкрити «Лелеки над озером»" sub={S} testId="tile" /> },
      { name: "Hover", width: 176, draw: held(["hover"], "Човен") },
      { name: "Focus", width: 176, draw: held(["focus"]) },
      { name: "Picked", width: 176, draw: <Tile onPick={() => {}} picked src={PICTURE} title="Лелеки над озером" label="Лелеки над озером" sub={S} /> },
      { name: "No picture, with progress", width: 176, draw: <Tile href="/projects" src={null} share={0.4} title="Sampler 5" label="Відкрити «Sampler 5»" sub={<ProjectLine rest={["усе є", "≈ 7 днів"]} />} /> },
      { name: "Picture on its way", width: 176, draw: <Tile href="/patterns" src={undefined} title="Лелеки над озером" label="Відкрити «Лелеки над озером»" sub={S} /> },
      { name: "Can't be chosen", width: 176, draw: <Tile onPick={() => {}} disabled src={NIGHT} title="Зимова сова" label="Зимова сова" sub={S} /> },
      { name: "With ⋯", width: 176, draw: <Tile href="/patterns" src={PICTURE} title="Дуже довга назва вишивки — лелеки над озером" label="Відкрити" sub={S} menu={more} testId="tile-more" /> },
      { name: "One of several is chosen", width: 340, draw: <Choice /> },
      { name: "Beside a graph: its colour, how much is stitched", width: 204, draw: <Tiles close><Tile href="/projects" src={PICTURE} mark="var(--series-5)" square stitched={0.95} title="Лелеки над озером" label="Відкрити «Лелеки над озером»" sub="3 900 хрестиків, 9 днів" testId="tile-marked" /></Tiles> },
      { name: "It is pointed at", width: 204, draw: <Tiles close><Tile href="/projects" src={PICTURE} mark="var(--series-5)" square pointed="ring" title="Лелеки над озером" label="Відкрити «Лелеки над озером»" sub="3 900 хрестиків, 9 днів" /></Tiles> },
      { name: "Another one is", width: 204, draw: <Tiles close><Tile href="/projects" src={NIGHT} mark="var(--series-7)" square pointed="pale" title="Зимова сова" label="Відкрити «Зимова сова»" sub="40 хрестиків, 2 дні" /></Tiles> },
      { name: "Phone, the last of an odd number", width: 380, draw: <Tiles testId="odd"><Tile href="/projects" src={NIGHT} share={0.08} title="Зимова сова" label="Відкрити «Зимова сова»" sub={<ProjectLine need="бракує 2" rest={["≈ 24 дні"]} />} menu={more} /></Tiles> },
    ]} />
  );
}
