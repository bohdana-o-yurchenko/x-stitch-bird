import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { ItemPicture, type PictureSrc } from "./ItemPicture";
import s from "./usesList.module.css";

/** The list the rows stand in. */
export const usesListClass = s.list;

/** Something a material is used in (`UsesList`): a row of the lists' size, without ⋯; `line`: what is said of the material there. All of it opens it. */
export function InUseRow({ href, name, src, photo, line }: { href: React.ComponentProps<typeof Link>["href"]; name: string; src: PictureSrc; photo?: boolean; line: ReactNode }) {
  return (
    <li>
      <Link className={s.row} href={href}>
        <ItemPicture src={src} photo={photo} small className={s.picture} />
        <span className={s.text}><b>{name}</b>{line}</span>
      </Link>
    </li>
  );
}
