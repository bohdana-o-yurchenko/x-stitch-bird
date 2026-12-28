const CODE_KEYS: Record<string, string> = { BracketLeft: "[", BracketRight: "]", Minus: "-", Equal: "=", NumpadAdd: "+", NumpadSubtract: "-" };

/**
 * The key a binding names. A layout of another alphabet (Ukrainian: З for P, Я for Z) types a letter the keymap
 * doesn't know — then the physical key decides, so shortcuts sit on the same keys in every layout.
 */
export function keyOf(e: { key: string; code?: string }): string {
  const key = e.key.toLowerCase();
  // the digit row is digits whatever Shift or the layout types there (Shift+1 = "!", AZERTY's 1 = "&")
  const row = /^Digit(\d)$/.exec(e.code ?? "")?.[1];
  if (row) return row;
  if (key.length !== 1 || /^[\x20-\x7e]$/.test(key) || !e.code) return key;
  const letter = /^Key([A-Z])$/.exec(e.code)?.[1], digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1];
  return letter?.toLowerCase() ?? digit ?? CODE_KEYS[e.code] ?? key;
}
