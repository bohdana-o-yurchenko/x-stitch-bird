// How a colour is named in a list or a table: "Brand code", and its name when that says more than the code.

/** A colour's name, left out when it only repeats the code (a colour without a name of its own). */
export const shownName = (c: { code: string; name?: string }): string | undefined => (c.name !== c.code ? c.name : undefined);

export const colourLabel = (c: { brand: string; code: string; name?: string; hex: string; kind?: string }) => ({
  label: `${c.brand} ${c.code}`,
  name: shownName(c),
  hex: c.hex,
  round: c.kind === "bead",
});
