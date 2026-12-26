"use client";

import type { Library } from "@/editor/library";
import type { PatternSummary } from "@/editor/types";
import { DesignPickView } from "./DesignPickView";
import { LinkDesignView } from "./LinkDesignView";
import { useLinkDesign } from "./useLinkDesign";

/** Link a design to a project: picked as in New project. */
export function LinkDesignDialog({ lib, patterns, onLink, onClose }: { lib: Library; patterns: PatternSummary[]; onLink: (p: PatternSummary) => Promise<void>; onClose: () => void }) {
  const d = useLinkDesign(lib, patterns);
  return (
    <LinkDesignView picked={d.picked} onLink={onLink} onClose={onClose}>
      <DesignPickView lib={lib} pick={d.pick} picked={d.picked} onPick={d.setPicked} onOpen={(p) => void onLink(p).then(onClose)} />
    </LinkDesignView>
  );
}
