"use client";

import { Group } from "../../common/Group";
import { SourcePick } from "../../common/SourcePick";
import { Button } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import type { Pose } from "../poses";
import { Posed, SampleBoard } from "../StateBoard";

const paused = (as: Pose[], on = "button") => <Posed as={as} on={on}><Group title="На паузі" count={2} status="paused" defaultOpen={false} /></Posed>;
const rows = <p style={{ margin: 0, padding: "12px 0" }}>Зимова сова</p>;

export function GroupExample() {
  const touch = useFormFactor() !== "laptop";
  const tools = <>{!touch && <Button icon="edit">Змінити кольори…</Button>}<SourcePick what="муліне" value="stash" size={touch ? "lg" : "md"} testId="group-source" onChange={() => {}} /></>;
  return (
    <SampleBoard items={[
      { name: "Open, with a hint", width: 560, draw: <Group title="Вишиваю" count={1} status="active" hint="першими отримують матеріали" testId="live-group">{rows}</Group> },
      { name: "Closed", width: 260, draw: <Group title="Завершено" count={2} status="done" defaultOpen={false}>{rows}</Group> },
      { name: "Pointed at", width: 260, draw: paused(["hover"]) },
      { name: "Focus", width: 260, draw: paused(["focus"]) },
      { name: "Pressed", width: 260, draw: paused(["hover", "press"]) },
      { name: "A project’s materials: for the whole group on the right", width: 780, draw: <Group title="Муліне" icon="spool" info={touch ? undefined : "6 кольорів, бракує 2"} shut="6 кольорів, бракує 2" tools={tools} testId="live-floss">{rows}</Group> },
      { name: "Closed: it still says what is missing", width: 780, draw: <Group title="Муліне" icon="spool" shut="6 кольорів, бракує 2" tools={tools} defaultOpen={false}>{rows}</Group> },
      { name: "In a page’s list: the rows right under it", width: 780, draw: <Group list title="Вишиваю" count={4} status="active">{rows}</Group> },
      { name: "In a list of projects: the rows beside it", width: 780, draw: <Group beside title="Вишиваю" count={1} status="active" hint="першими отримують матеріали">{rows}</Group> },
      { name: "A project is dragged onto it", width: 780, draw: <Group beside over title="Хочу вишити" count={2} status="wish" hint="нічого не відкладається">{rows}</Group> },
      { name: "A long name", width: 328, draw: <Group title="Олена Кульчицька-Вишивальниця та її майстерня" count={12} defaultOpen={false}>{rows}</Group> },
    ]} />
  );
}
