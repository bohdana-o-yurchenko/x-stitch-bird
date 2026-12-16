import { describe, expect, it } from "vitest";
import { formFactorFrom, MOBILE_SCREENS, PHONE_QUERY, TABLET_QUERY } from "./formFactor";

/** Until the phone screens are released a tablet is a laptop. */
const TABLET = MOBILE_SCREENS ? "tablet" : "laptop";

/** A screen answering the two queries as a browser would: `w` × `h` CSS px, touch or mouse. */
function screen(w: number, h: number, coarse: boolean) {
  return (q: string) => {
    if (q === PHONE_QUERY) return w < 600 || (h < 600 && coarse);
    if (q === TABLET_QUERY) return coarse && w >= 600 && h >= 600;
    throw new Error(q);
  };
}

describe("the device class (D7, mobile 2.2)", () => {
  it("the shortest side under 600 is a phone — 599 yes, 600 no — and a phone turned sideways stays one", () => {
    expect(formFactorFrom(screen(599, 900, true))).toBe("phone");
    expect(formFactorFrom(screen(412, 915, true))).toBe("phone");
    expect(formFactorFrom(screen(915, 412, true))).toBe("phone");
    expect(formFactorFrom(screen(600, 900, true))).toBe(TABLET);
    expect(formFactorFrom(screen(900, 599, true))).toBe("phone");
    expect(formFactorFrom(screen(900, 600, true))).toBe(TABLET);
  });

  it("a touch screen of 600 and more is a tablet (once released); the same with a mouse is a laptop", () => {
    expect(formFactorFrom(screen(800, 1280, true))).toBe(TABLET);
    expect(formFactorFrom(screen(1280, 800, true))).toBe(TABLET);
    expect(formFactorFrom(screen(1280, 800, false))).toBe("laptop");
    expect(formFactorFrom(screen(700, 800, false))).toBe("laptop");
  });

  it("a short laptop window stays a laptop; a narrow one is the phone layout", () => {
    expect(formFactorFrom(screen(1200, 500, false))).toBe("laptop");
    expect(formFactorFrom(screen(480, 900, false))).toBe("phone");
  });
});
