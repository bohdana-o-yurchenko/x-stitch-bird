"use client";

import { Button, Tooltip } from "../../kit";
import { definePlay, text } from "./play";

export const TooltipPlay = definePlay({
  height: 160,
  knobs: { text: text("Заповнений прямокутник"), keys: text("⇧R") },
  draw: ({ text, keys }) => (
    <div style={{ display: "grid", justifyItems: "start", gap: 16 }}>
      <Tooltip keys={keys ? keys.split(" ").filter(Boolean) : undefined}>{text}</Tooltip>
      <Button title={keys ? `${text} (${keys})` : text}>Наведіть сюди</Button>
    </div>
  ),
});
