"use client";

import { useState } from "react";
import { STATUSES, type Status } from "@/core/projects/projects";
import { StatusSelect } from "../../common/StatusSelect";
import { IconButton, MoreMenu } from "../../kit";
import { Posed, SampleBoard } from "../StateBoard";
import type { Pose } from "../poses";

const go = () => {};
function Pick({ start = "active", ...rest }: { start?: Status } & Partial<Parameters<typeof StatusSelect>[0]>) {
  const [value, setValue] = useState<Status>(start);
  return <StatusSelect value={value} onChange={setValue} {...rest} />;
}
const star = (off?: boolean) => <IconButton icon="star" variant="accent" label="У фокусі" pressed disabled={off} />;
const more = <MoreMenu label="Ще" items={[{ label: "Поділитися…", icon: "share", onClick: go }]} />;
const posed = (as: Pose[]) => <Posed as={as} on="button"><Pick /></Posed>;

export function StatusSelectExample() {
  return (
    <SampleBoard items={[
      { name: "Every status", width: 228, draw: <div style={{ display: "grid", gap: 8 }}>{STATUSES.map((st) => <Pick key={st} start={st} testId={`live-${st}`} />)}</div> },
      { name: "On a project’s page", width: 328, draw: <Pick ground say place={1}>{star()}{more}</Pick> },
      { name: "In New project", width: 228, draw: <Pick start="kitting" say /> },
      { name: "Hover", width: 228, draw: posed(["hover"]) },
      { name: "Focus", width: 228, draw: posed(["focus"]) },
      { name: "Disabled", width: 228, draw: <Pick disabled /> },
      { name: "Read-only", width: 328, draw: <StatusSelect ground say place={1} value="active">{star(true)}</StatusSelect> },
    ]} />
  );
}
