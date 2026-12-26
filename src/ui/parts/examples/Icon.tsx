"use client";

import { Icon, ICONS, type IconName } from "../../kit";
import { SampleBoard, SignGrid } from "../StateBoard";

/** Every sign there is, and the three sizes; the star of a project in focus is filled. */
export function IconExample() {
  return (
    <>
      <SignGrid>
        {(Object.keys(ICONS) as IconName[]).map((name) => <Icon key={name} name={name} />)}
      </SignGrid>
      <SampleBoard items={[
        { name: "16, in text", draw: <Icon name="spool" size="sm" /> },
        { name: "18, in controls", draw: <Icon name="spool" /> },
        { name: "22, navigation", draw: <Icon name="spool" size="lg" /> },
        { name: "In focus", draw: <Icon name="star" on /> },
      ]} />
    </>
  );
}
