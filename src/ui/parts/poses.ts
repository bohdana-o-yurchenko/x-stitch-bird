import { useEffect } from "react";

/** The states a hand or the keyboard gives, shown without one: `data-pose` on the element. */
export type Pose = "hover" | "focus" | "press";

const POSE_OF: Record<string, Pose> = { hover: "hover", active: "press", focus: "focus", "focus-visible": "focus" };

/** A selector that also takes the posed element: `:hover` is the real one or `data-pose="hover"`, as strong as before. */
export function posed(selector: string): string {
  if (selector.includes("data-pose")) return selector;
  return selector
    .replace(/:focus-within(?![\w-])/g, ':is(:focus-within,[data-pose~="focus"],:has([data-pose~="focus"]))')
    .replace(/:(hover|active|focus-visible|focus)(?![\w-])/g, (was, name: string) => `:is(${was},[data-pose~="${POSE_OF[name]}"])`);
}

function poseRules(rules: CSSRuleList) {
  for (const rule of rules) {
    if (rule instanceof CSSStyleRule) {
      const next = posed(rule.selectorText);
      if (next !== rule.selectorText) rule.selectorText = next;
    }
    if ("cssRules" in rule) poseRules(rule.cssRules as CSSRuleList);
  }
}

function poseSheets() {
  for (const sheet of document.styleSheets) {
    try {
      poseRules(sheet.cssRules);
    } catch {
      // another site's stylesheet can't be read; the app's own all can
    }
  }
}

/** Every stylesheet of the page takes `data-pose`, also one that comes later: the parts' own CSS needs nothing for it. */
export function usePosedStyles() {
  useEffect(() => {
    poseSheets();
    document.head.addEventListener("load", poseSheets, true);
    return () => document.head.removeEventListener("load", poseSheets, true);
  }, []);
}
