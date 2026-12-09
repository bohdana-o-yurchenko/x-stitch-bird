"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { Disclosure } from "../kit";
import { local } from "@/core/storageKey";

const KEY = "sections";

function read(): Record<string, boolean> {
  try {
    return JSON.parse(local.get(KEY) || "{}") as Record<string, boolean>;
  } catch {
    return {};
  }
}

/** In the side panel the panel draws the header and folds it (SPEC §15.32): a section is then just its content. */
export const InSidePanel = createContext(false);

/** A collapsible side-panel section whose open/closed state is remembered in this browser (per section `id`). */
export function Section({ id, title, defaultOpen = false, testId, children }: { id: string; title: string; defaultOpen?: boolean; testId?: string; children: ReactNode }) {
  const inPanel = useContext(InSidePanel);
  const [open, setOpen] = useState(() => read()[id] ?? defaultOpen);
  if (inPanel)
    return (
      <div data-section={id} data-testid={testId}>
        {children}
      </div>
    );
  const toggle = (now: boolean) => {
    setOpen(now);
    try {
      local.set(KEY, JSON.stringify({ ...read(), [id]: now }));
    } catch {
      // private mode: the state just isn't remembered
    }
  };
  return (
    <Disclosure look="section" summary={title} open={open} onToggle={toggle} testId={testId} data={{ "data-section": id }}>
      {children}
    </Disclosure>
  );
}

