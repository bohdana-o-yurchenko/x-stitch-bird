"use client";

import { STATUSES } from "@/core/projects/projects";
import { useTranslations } from "next-intl";
import { StatusSign } from "../../common/StatusSign";
import { SampleBoard } from "../StateBoard";

export function StatusSignExample() {
  const t = useTranslations("projectsPage");
  const list = (size?: "sm") => (
    <div style={{ display: "grid", gap: 12 }}>
      {STATUSES.map((st) => <span key={st} style={{ display: "flex", alignItems: "center", gap: 8, font: size && "var(--type-note)" }}><StatusSign status={st} size={size} />{t(`status_${st}`)}</span>)}
    </div>
  );
  return <SampleBoard items={[{ name: "Beside the word", width: 150, draw: list() }, { name: "In a row, 16", width: 150, draw: list("sm") }]} />;
}
