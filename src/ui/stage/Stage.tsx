"use client";

import { ChartCanvas } from "./ChartCanvas";
import { LiveBar } from "./LiveBar";
import { MatchBar } from "./MatchBar";
import { SelectionActions } from "./SelectionActions";
import { useStage } from "./useStage";
import { ZoomControls } from "./ZoomControls";

export function Stage() {
  const { selectionActions } = useStage();
  return (
    <>
      <ChartCanvas />
      {selectionActions && <SelectionActions />}
      <LiveBar />
      <MatchBar />
      <ZoomControls />
    </>
  );
}
