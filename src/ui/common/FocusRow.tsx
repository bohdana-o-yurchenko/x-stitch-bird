"use client";

import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cx, Meter } from "../kit";
import { ItemPicture, type PictureSrc } from "./ItemPicture";
import { percent } from "./progressFormat";
import s from "./focusRow.module.css";

/**
 * A project in focus as one row, so three fit on a phone at once: the picture, the name, what is missing and the days left
 * (`line`), how much is stitched; `action`: the needle that opens today's crosses (`LogButton`). The rest of it opens the project.
 */
export function FocusRow({ href, name, label, src, photo, line, share, action, testId }: {
  href: React.ComponentProps<typeof Link>["href"];
  name: string;
  /** The link's name for screen readers ("Open …"). */
  label: string;
  src: PictureSrc;
  photo?: boolean;
  line?: ReactNode;
  /** 0–1; null: not known. */
  share: number | null;
  action?: ReactNode;
  testId?: string;
}) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  return (
    <div className={s.row} data-testid={testId}>
      <ItemPicture src={src} photo={photo} small className={s.picture} />
      <div className={s.text}>
        <Link href={href} className={s.name} aria-label={label}>{name}</Link>
        {line}
        {share !== null && (
          <div className={s.progress}>
            {share > 0 && <Meter size="thin" label={t("progressTitle")} value={Math.round(share * 100)} />}
            <span className={cx(s.percent, !share && s.none)}>{percent(share, locale)}</span>
          </div>
        )}
      </div>
      {action && <span className={s.action}>{action}</span>}
    </div>
  );
}
