"use client";

import { DeviceRow } from "../../common/DeviceRow";
import { useFormFactor } from "../../hooks/useFormFactor";
import { Button, Tag } from "../../kit";
import { SampleBoard } from "../StateBoard";

export function DeviceRowExample() {
  const size = useFormFactor() === "laptop" ? "md" : "lg";
  return (
    <SampleBoard items={[
      { name: "This device", width: 340, draw: <DeviceRow heading name="Цей пристрій" note="Mac, Chrome" end={<Tag tone="success">Встановлено</Tag>} /> },
      { name: "A phone", width: 340, draw: <DeviceRow name="Android, Chrome" note="синхронізовано вчора" testId="live-phone" /> },
      { name: "With an action", width: 340, draw: <DeviceRow name="Mac, Safari" note="синхронізовано сьогодні, 14:20" end={<Button icon="out" size={size}>Вийти</Button>} /> },
      { name: "Busy", width: 340, draw: <DeviceRow name="Mac, Safari" note="синхронізовано 3 дні тому, чекають 2" end={<Button icon="out" size={size} busy>Вийти</Button>} /> },
    ]} />
  );
}
