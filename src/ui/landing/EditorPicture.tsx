"use client";

import dynamic from "next/dynamic";
import s from "./editorPicture.module.css";

/** Made of the editor's real parts, far down the page: they come by themselves, after its words. */
const EditorParts = dynamic(() => import("./EditorParts").then((m) => m.EditorParts), { ssr: false });

/** The editor with the stork's design in it: a picture, nothing in it is pressed. Its chart is drawn by the crosses (scene 3). */
export function EditorPicture({ className, label }: { className: string; label: string }) {
  return (
    <div className={className} data-scene={3}>
      <div className={s.window} role="img" aria-label={label}>
        <div className={s.inside} inert><EditorParts /></div>
      </div>
    </div>
  );
}
