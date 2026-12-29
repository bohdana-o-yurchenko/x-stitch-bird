"use client";

import { Button, Placeholder, type BirdKind } from "../../kit";
import { choice, definePlay, flag, optionalIcon, some, text, width } from "./play";

export const PlaceholderPlay = definePlay({
  height: 420,
  knobs: {
    kind: choice<"empty" | "error" | "notFound">({ empty: 1, error: 1, notFound: 1 }, "empty"),
    title: text("Тут ще порожньо"),
    hint: text("Почніть з нового проєкту."),
    art: choice<BirdKind | "logo" | "none">({ none: 1, twig: 1, key: 1, look: 1, torn: 1, sleep: 1, gift: 1, logo: 1 }, "none"),
    icon: optionalIcon(),
    size: choice<"sm" | "md">({ sm: 1, md: 1 }, "md"),
    heading: choice<"h1" | "h2" | "none">({ none: 1, h1: 1, h2: 1 }, "none"),
    button: flag(true),
    width: width(520),
  },
  draw: ({ title, hint, art, icon, heading, button, ...v }) => (
    <Placeholder {...v} title={title} hint={hint || undefined} art={some(art)} icon={some(icon)} heading={some(heading)}>{button ? <Button>Новий проєкт</Button> : undefined}</Placeholder>
  ),
});
