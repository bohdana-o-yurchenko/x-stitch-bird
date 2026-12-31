import { cx, Preview } from "../kit";
import s from "./itemPicture.module.css";

/** A picture's link or data: URL · null: there is none · undefined: on its way. */
export type PictureSrc = string | null | undefined;

/** The picture of a design or a project, always a square it fills: a chart crisp, a kit's `photo` smooth. `small`: in a row. `className`: its size. */
export function ItemPicture({ src, photo, small, className }: { src: PictureSrc; photo?: boolean; small?: boolean; className?: string }) {
  return <Preview src={src} loading={src === undefined} fit="cover" ratio="1 / 1" pixelated={!photo} className={cx(s.picture, small && s.small, className)} />;
}
