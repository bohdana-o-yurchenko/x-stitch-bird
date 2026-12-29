"use client";

import { LinkRow, PictureRow } from "../../common/LinkRow";
import { Button } from "../../kit";
import { PICTURE } from "../samples";
import { choice, definePlay, flag, icon, text, width } from "./play";

export const LinkRowPlay = definePlay({
  knobs: {
    kind: choice<"link" | "button" | "picture">({ link: 1, button: 1, picture: 1 }, "link"),
    icon: icon("cloud"),
    title: text("Синхронізація"),
    sub: text("Синхронізовано, 14:20"),
    bad: flag(),
    picture: flag(true),
    width: width(340),
  },
  draw: ({ kind, icon, title, sub, bad, picture }) => (kind === "picture"
    ? <PictureRow src={picture ? PICTURE : null} title={title} action={<Button>Замінити</Button>} />
    : kind === "link"
      ? <LinkRow icon={icon} title={title} sub={sub || undefined} bad={bad} href="/help" />
      : <LinkRow icon={icon} title={title} sub={sub || undefined} bad={bad} onClick={() => {}} />),
});
