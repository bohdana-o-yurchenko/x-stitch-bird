"use client";

import { HelpLink } from "../../common/HelpLink";
import { definePlay } from "./play";

export const HelpLinkPlay = definePlay({
  knobs: {},
  draw: () => <h2 style={{ margin: 0, font: "var(--type-section)" }}>Проєкти<HelpLink to="projects#queue" /></h2>,
});
