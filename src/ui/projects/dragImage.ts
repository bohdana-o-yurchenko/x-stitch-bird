import type { DragEvent } from "react";
import s from "./list.module.css";

/** What is carried while a project is dragged: its picture and name, not the whole row. */
export function liftOf(e: DragEvent<HTMLElement>, name: string) {
  const lift = document.createElement("div");
  lift.className = s.lift!;
  lift.setAttribute("aria-hidden", "true");
  const picture = e.currentTarget.querySelector("img");
  if (picture) {
    const img = document.createElement("img");
    img.src = picture.src;
    lift.append(img);
  }
  lift.append(name);
  document.body.append(lift);
  // as on the canvas: beside the pointer, a little above it
  e.dataTransfer.setDragImage(lift, -18, 28);
  // the browser takes its picture as the drag starts
  setTimeout(() => lift.remove(), 0);
}
