"use client";

import type { ReactNode } from "react";
import { Card, type IconName } from "../kit";
import s from "./projectPage.module.css";

/** One of a project's files: its section's name, a picture or its kind, its name and facts, what is done with it. */
export function FileCard({ title, icon, sign, name, facts, actions, testId }: { title: string; icon: IconName; sign: ReactNode; name: string; facts: string; actions: ReactNode; testId: string }) {
  return (
    <Card block icon={icon} title={title} testId={testId}>
      <div className={s.fileRow}>
        {sign}
        <span className={s.fileWhat}><b>{name}</b><small>{facts}</small></span>
        {actions}
      </div>
    </Card>
  );
}
