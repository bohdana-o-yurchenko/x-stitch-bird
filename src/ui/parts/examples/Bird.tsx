"use client";

import { Bird, type LargeBird, type SmallBird } from "../../kit";
import { SampleBoard } from "../StateBoard";

const LARGE: Record<LargeBird, string> = { empty: "Nothing here yet", noMatch: "Nothing matches", offline: "No connection", failed: "It didn’t work", gone: "It’s gone", done: "All done", choose: "Choose one", signIn: "Sign in", mail: "Nothing has arrived", laptop: "Open it on a laptop", gift: "From us to you" };
const SMALL: Record<SmallBird, string> = { empty: "Nothing here yet", noMatch: "Nothing matches", offline: "No connection", failed: "It didn’t work", gone: "It’s gone", done: "All done", choose: "Choose one", signIn: "Sign in" };
const kinds = <K extends string>(all: Record<K, string>) => Object.entries(all) as [K, string][];

export function BirdExample() {
  return (
    <SampleBoard items={[
      ...kinds(LARGE).map(([kind, name]) => ({ name, draw: <Bird kind={kind} /> })),
      ...kinds(SMALL).map(([kind, name]) => ({ name: `Small: ${name}`, draw: <Bird size="sm" kind={kind} /> })),
    ]} />
  );
}
