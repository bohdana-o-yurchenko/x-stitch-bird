"use client";

import { useState } from "react";
import { BottomNav, type NavPlace } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import type { Pose } from "../poses";
import { Posed, SampleBoard } from "../StateBoard";

const PLACES: NavPlace[] = [
  { id: "projects", label: "Проєкти", icon: "hoop", href: "#projects" },
  { id: "stash", label: "Запаси", icon: "spool", href: "#stash" },
  { id: "stats", label: "Статистика", icon: "stats", href: "#stats" },
  { id: "me", label: "Я", icon: "me", href: "#me" },
];

function Live({ start = "projects", pose = [], wide = false, testId }: { start?: string; pose?: readonly Pose[]; wide?: boolean; testId?: string }) {
  const [at, setAt] = useState(start);
  return <Posed as={pose} on="a:nth-child(2)"><BottomNav label="Розділи" places={PLACES} current={at} onGo={(p) => setAt(p.id)} wide={wide} testId={testId} /></Posed>;
}

/** The board BottomNav-states: on a phone the names under the signs, on a tablet beside them. */
export function BottomNavExample() {
  const touch = useFormFactor() !== "laptop"; // a phone's window has no room for a tablet's
  return (
    <SampleBoard items={[
      { name: "Phone", width: 412, draw: <Live testId="live-nav" /> },
      { name: "Phone: the second one hovered", width: 412, draw: <Live pose={["hover"]} /> },
      { name: "Focus", width: 412, draw: <Live pose={["focus"]} /> },
      { name: "Pressed", width: 412, draw: <Live pose={["press"]} /> },
      ...(touch ? [] : [{ name: "Tablet", width: 800, draw: <Live start="stash" wide /> }]),
    ]} />
  );
}
