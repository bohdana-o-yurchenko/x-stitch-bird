import { lightOf } from "@/core/looks";
import { savedLook } from "../theme/appTheme";

/** The landing in the colour this browser chose, always light: its pictures are of black floss on the page itself. */
export function showLandingLook(page: HTMLElement) {
  page.dataset.theme = lightOf(savedLook());
}

/** The same before the first paint, from what the boot script put on <html>; stands in the page's only child. */
export const LANDING_LOOK_SCRIPT = `try{var k=document.documentElement.dataset.theme;if(k)document.currentScript.parentElement.parentElement.dataset.theme=k.replace("dark","light")}catch(e){}`;
