"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { tipDue, tipsInOrder, today, type Tip } from "@/core/tips/tips";
import { useEditor, useEditorState, useKeyNames } from "../hooks/editor";
import { targetBoxes, type Box } from "../hooks/useTargetBoxes";

/** Waits this long once the editor is calm before today's tip shows: not in the middle of starting up. */
const SETTLE_MS = 4_000;
/** How long "Show me" points at the place. */
const SPOT_MS = 4_500;

/** Targets that live in the side panel: it's opened for them. */
const IN_PANEL = (n: string) => n.startsWith("side-") || n === "add-key" || n === "highlight";

/** The room left around what "Show me" points at, px. */
const SPOT_PAD = 5;

/** Whether the card is open, and opening it by itself once a day when the editor is calm. */
export function useTipOfTheDay() {
  const ed = useEditor();
  const open = useEditorState((st) => st.tipCard);
  const ready = useEditorState((st) => st.ready && st.accountKnown && !st.arriving);
  // something else has the person's attention: no tip now
  const busy = useEditorState((st) => !!st.dialog || !!st.guide || !!st.pendingTip || !!st.keyForm || !!st.match || !!st.floating);

  useEffect(() => {
    if (!ready || busy || open) return;
    let cancelled = false;
    const t = setTimeout(() => {
      // another device's seen tips may have come in since the start
      void ed.tips.refresh().then(() => {
        if (cancelled) return;
        if (!tipDue(ed.tips.state, today()) || ed.state.tipCard) return;
        if (!tipsInOrder(ed.tips.state, !!ed.state.account).length) return;
        ed.store.setState({ tipCard: "auto" });
      });
    }, SETTLE_MS);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [ed, ready, busy, open]);

  return { open, close: () => ed.store.setState({ tipCard: null }) };
}

/** An open card: the tip shown, browsing the others, "Show me", and whether tips come by themselves. */
export function useTipCard(auto: boolean, onClose: () => void) {
  const ed = useEditor();
  const keys = useKeyNames();
  const mac = ed.isMac;
  // the tips as they stood when the card opened: browsing doesn't reshuffle them
  const [list] = useState<Tip[]>(() => tipsInOrder(ed.tips.state, !!ed.state.account));
  const [i, setI] = useState(0);
  const [daily, setDaily] = useState(!ed.tips.state.off);
  const [spot, setSpot] = useState<Box[] | null>(null);
  const tip = list[i];

  // each tip shown counts as seen; the first one opened by itself is today's
  useEffect(() => {
    if (!tip) return;
    ed.tips.markShown(tip.id);
  }, [ed, tip]);
  useEffect(() => {
    if (auto) ed.tips.shownToday();
  }, [ed, auto]);

  // Esc closes it, unless a menu or dialog is the one to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !ed.state.dialog && !ed.state.menuReveal && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ed, onClose]);

  const values = { mod: mac ? "⌘" : "Ctrl+", shift: mac ? "⇧" : "Shift+", shiftKey: mac ? "⇧" : "Shift", alt: keys.alt, undo: keys.undo, redo: keys.redo };

  const showMe = () => {
    const show = tip?.show;
    if (!show) return;
    if (ed.state.panelCollapsed && (show.section || show.targets.some(IN_PANEL))) void ed.commands.run("panel.toggle");
    if (show.section) ed.showSection(show.section);
    if (show.menu) ed.store.setState({ menuReveal: { menu: show.menu, path: show.reveal ?? [] } });
    // once the panel, section or menu is drawn
    requestAnimationFrame(() => requestAnimationFrame(() => setSpot(targetBoxes(show.targets, SPOT_PAD))));
  };
  const endSpot = () => {
    setSpot(null);
    if (tip?.show?.menu) ed.store.setState({ menuReveal: null });
  };
  useEffect(() => {
    if (!spot) return;
    const done = setTimeout(endSpot, SPOT_MS);
    const away = () => endSpot();
    window.addEventListener("pointerdown", away, true);
    return () => {
      clearTimeout(done);
      window.removeEventListener("pointerdown", away, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one spotlight at a time
  }, [spot]);
  // the menu held open by "Show me" lets go when the card goes
  useLayoutEffect(() => () => {
    if (ed.state.menuReveal) ed.store.setState({ menuReveal: null });
  }, [ed]);

  const go = (d: number) => {
    endSpot();
    setI((n) => (n + d + list.length) % list.length);
  };

  return {
    tip, i, count: list.length, values, spot, daily, showMe, go, onClose,
    toggleDaily: (v: boolean) => {
      setDaily(v);
      ed.tips.setOff(!v);
    },
  };
}

export type TipCardVM = ReturnType<typeof useTipCard>;
