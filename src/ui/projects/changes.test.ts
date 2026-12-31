import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";
import messages from "../../../messages/en.json";

const said = vi.hoisted(() => ({ error: vi.fn(), toast: vi.fn() }));
vi.mock("../common/PageToast", () => ({ showError: said.error, showToast: said.toast }));
vi.mock("react-dom", async (real) => ({ ...(await real<typeof import("react-dom")>()), flushSync: (f: () => void) => f() }));
const { useChange } = await import("./changes");

function change() {
  let run!: ReturnType<typeof useChange>;
  const Probe = () => ((run = useChange()), null);
  renderToString(createElement(NextIntlClientProvider, { locale: "en", timeZone: "UTC", messages } as never, createElement(Probe)));
  return run;
}
/** Not saved the first time, saved the second. */
const second = () => vi.fn<() => Promise<(() => Promise<boolean>) | null>>().mockResolvedValueOnce(null).mockResolvedValue(async () => true);

beforeEach(() => vi.clearAllMocks());

describe("a change that wasn't saved", () => {
  it("is said with Try again, which makes the same change once more", async () => {
    const act = second();
    expect(await change()(act, () => "Moved")).toBe(false);
    const [text, again, action] = said.error.mock.calls[0]!;
    expect(text).toBe(messages.projectsPage.notSaved);
    expect(action).toBe("Try again");
    expect(await again()).toBe(true);
    expect(act).toHaveBeenCalledTimes(2);
    expect(said.toast).toHaveBeenLastCalledWith("Moved", expect.any(Function));
    expect(said.error).toHaveBeenCalledTimes(1);
  });

  it("started from a field that stays open: only said, it is pressed again there", async () => {
    expect(await change()(second(), () => "Added", { stays: true })).toBe(false);
    expect(said.error.mock.calls[0]![1]).toBeUndefined();
  });
});
