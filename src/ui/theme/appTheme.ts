import { DEFAULT_LOOK, readLook, type Look } from "@/core/looks";
import { local, storageKey } from "@/core/storageKey";

/** The look this browser chose (☰ ▸ Theme); the default when nothing is stored, or storage is blocked. */
export function savedLook(): Look {
  try {
    return readLook(local.get("look"), local.get("theme"));
  } catch {
    return DEFAULT_LOOK;
  }
}

/**
 * Shows the look: `data-theme` on <html> (the default has none), and the browser's colour for the page (the installed
 * app's title bar, SPEC §15.50): the look's ground. Remembers nothing: showing isn't choosing.
 */
export function applyLook(look: Look) {
  if (look === DEFAULT_LOOK) delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = look;
  themeColour(getComputedStyle(document.documentElement).getPropertyValue("--bg").trim());
}

/** The person chose it: shown, and remembered in this browser. */
export function chooseLook(look: Look) {
  applyLook(look);
  try {
    local.set("look", look);
  } catch {
    // private mode: the look just isn't remembered
  }
}

function themeColour(colour: string) {
  if (!colour) return;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.append(meta);
  }
  meta.content = colour;
}

/** Runs before the first paint (inlined in the page head) so a dark look never flashes light. */
export const LOOK_BOOT_SCRIPT = `try{var k=(${readLook.toString()})(localStorage.getItem("${storageKey("look")}"),localStorage.getItem("${storageKey("theme")}"));if(k!=="${DEFAULT_LOOK}")document.documentElement.dataset.theme=k}catch(e){}`;
