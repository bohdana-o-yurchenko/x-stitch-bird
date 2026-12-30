"use client";

import { SampleListPage } from "../examples/ListPage";
import { definePlay, number } from "./play";

export const ListPagePlay = definePlay({
  height: 620,
  contain: true,
  knobs: { rows: number(9, { max: 40 }), few: number(3, { max: 3 }) },
  draw: (v) => <div data-page-scroller style={{ display: "flex", flexDirection: "column", height: 580, overflowY: "auto" }}><SampleListPage {...v} /></div>,
});
