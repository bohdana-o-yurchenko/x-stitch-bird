"use client";

import { MaterialMore, MaterialPanel, EmptyPanel } from "../../common/MaterialPanel";
import { OrderButton } from "../../common/OrderButton";
import { OwnStock } from "../../common/OwnStock";
import { SpecialDiagram } from "../../common/SpecialDiagram";
import { UsesList } from "../../common/UsesList";
import { BUILT_IN_SPECIALS } from "@/core/specials/specials";
import { choice, definePlay, flag, Opener, text } from "./play";

interface Shown { code: string; name: string; hex: string; facts: string; unknown: boolean; picture: boolean; tags: boolean; menu: boolean; act: boolean; stash: boolean; more: boolean; uses: boolean }
const stitch = BUILT_IN_SPECIALS[0]!;

function Panel({ sheet, onClose, v }: { sheet: boolean; onClose: () => void; v: Shown }) {
  return (
    <MaterialPanel sheet={sheet} onClose={onClose} label={v.code} bodyKey={v.code} testId="pg-panel" hex={v.picture ? undefined : v.hex} unknown={v.unknown}
      picture={v.picture ? <SpecialDiagram w={stitch.w} h={stitch.h} lines={stitch.lines} size="lg" /> : undefined} code={v.code || undefined} name={v.name || undefined} facts={v.facts || undefined}
      tags={v.tags ? [{ text: "мій" }] : undefined} menu={v.menu ? [{ label: "Змінити…", icon: "edit", onClick: () => {} }] : undefined}
      act={v.act ? <OrderButton wide amount="1 моток" onPress={() => {}} /> : undefined} stash={v.stash ? <OwnStock amount="3 мотки" meter={{ parts: { have: 20, coming: 0, missing: 0 }, label: "Треба 20 м" }} /> : undefined}
      more={v.more ? <MaterialMore title="Відповідники й схожі кольори" testId="pg-more"><p style={{ margin: 0 }}>Anchor 403</p></MaterialMore> : undefined}
      uses={v.uses ? <UsesList title="У моїх дизайнах" items={[]} empty="Поки немає в жодному моєму дизайні." preview={async () => null} testId="pg-uses" /> : undefined} />
  );
}

export const MaterialPanelPlay = definePlay({
  height: 640,
  knobs: {
    shown: choice<"panel" | "sheet" | "nothing">({ panel: 1, sheet: 1, nothing: 1 }, "panel"),
    code: text("DMC 310"),
    name: text("Black"),
    hex: text("#000000"),
    facts: text("#000000, чорні"),
    unknown: flag(),
    picture: flag(),
    tags: flag(),
    menu: flag(true),
    act: flag(true),
    stash: flag(true),
    more: flag(true),
    uses: flag(true),
  },
  draw: ({ shown, ...v }) => shown === "nothing"
    ? <div style={{ height: 600, display: "flex" }}><EmptyPanel /></div>
    : shown === "sheet"
      ? <Opener>{(close) => <Panel sheet onClose={close} v={v} />}</Opener>
      : <div style={{ height: 600, display: "flex" }}><Panel sheet={false} onClose={() => {}} v={v} /></div>,
});
