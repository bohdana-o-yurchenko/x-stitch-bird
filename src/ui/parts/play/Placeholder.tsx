"use client";

import { Button, Placeholder, type LargeBird, type SmallBird } from "../../kit";
import { choice, definePlay, flag, some, text, width } from "./play";

export const PlaceholderPlay = definePlay({
  height: 420,
  knobs: {
    kind: choice<"empty" | "error" | "notFound">({ empty: 1, error: 1, notFound: 1 }, "empty"),
    title: text("Тут ще порожньо"),
    hint: text("Почніть з нового проєкту."),
    art: choice<LargeBird | "none">({ none: 1, empty: 1, noMatch: 1, offline: 1, failed: 1, gone: 1, done: 1, choose: 1, signIn: 1, mail: 1, laptop: 1, gift: 1 }, "none"),
    small: choice<SmallBird | "none">({ none: 1, empty: 1, noMatch: 1, offline: 1, failed: 1, gone: 1, done: 1, choose: 1, signIn: 1 }, "none"),
    size: choice<"sm" | "md">({ sm: 1, md: 1 }, "md"),
    heading: choice<"h1" | "h2" | "none">({ none: 1, h1: 1, h2: 1 }, "none"),
    button: flag(true),
    width: width(520),
  },
  draw: ({ title, hint, art, small, size, heading, button, kind }) => (
    <Placeholder {...(size === "sm" ? { size, art: some(small) } : { size, art: some(art) })} kind={kind} title={title} hint={hint || undefined} heading={some(heading)}>{button ? <Button>Новий проєкт</Button> : undefined}</Placeholder>
  ),
});
