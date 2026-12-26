"use client";

import { Bird, type BirdKind } from "../../kit";
import { SampleBoard } from "../StateBoard";

const KINDS: [BirdKind, string][] = [["twig", "Nothing here yet"], ["key", "Sign in first"], ["look", "Not found"], ["torn", "Couldn’t load"], ["sleep", "Nothing to do"], ["gift", "Coming soon"]];

export function BirdExample() {
  return <SampleBoard items={KINDS.map(([kind, name]) => ({ name, draw: <Bird kind={kind} /> }))} />;
}
