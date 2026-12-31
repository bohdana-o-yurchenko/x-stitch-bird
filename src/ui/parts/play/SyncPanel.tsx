"use client";

import type { ComponentProps } from "react";
import { SyncPanelView } from "../../common/SyncPanelView";
import { device, DOWN, others, PANEL, problem, LINES, STATUS } from "../syncSamples";
import { choice, definePlay, flag, number, width } from "./play";

type Props = ComponentProps<typeof SyncPanelView>;

export const SyncPanelPlay = definePlay({
  height: 640,
  knobs: {
    state: choice<Props["status"]["state"]>({ synced: 1, syncing: 1, offline: 1, attention: 1, notSynced: 1 } as Record<Props["status"]["state"], 1>, "synced"),
    pending: number(0),
    problems: number(0, { max: 4 }),
    firstTime: flag(),
    update: flag(),
    noRoom: flag(),
    fetching: flag(),
    askPhotos: flag(),
    otherDevices: flag(true),
    thisDevice: flag(true),
    width: width(432),
  },
  draw: ({ state, pending, problems, firstTime, update, noRoom, fetching, askPhotos, otherDevices, thisDevice }) => (
    <SyncPanelView status={{ ...STATUS, state, pending, problems, ...(firstTime ? { lastSynced: null, loading: { done: 1040, total: 2480 } } : {}) }}
      down={{ ...DOWN, ...(noRoom ? { phase: "done", noRoom: 24 } : {}), ...(fetching ? { phase: "running", done: 140, total: 380 } : {}), ...(askPhotos ? { asking: 340_000_000 } : {}) }}
      panel={{ ...PANEL, update, kinds: pending ? [["project", pending]] : [], stuck: problems > 0, line: (x) => LINES[x.key!]!, problems: [problem(1, "overridden"), problem(2, "deletedElsewhere"), problem(3, "deletedChanged"), problem(4)].slice(0, problems) }}
      device={thisDevice ? device : null} otherDevices={otherDevices ? others : null} onAsk={() => {}} />
  ),
});
