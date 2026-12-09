#!/usr/bin/env python3
"""
DMC's other stranded lines (SPEC §15.28, NOTICE.md) → src/core/catalog/data/dmc-lines.json as
[{line, art, rows: [[code, stranded twin]]}] — the codes from DMC's own product pages, which list every shade's
product id ("617-E_C310") in the page:

  https://www.dmc.com/FR/fr/products/mouline-etoile           (Mouliné Étoile, art. 617)
  https://www.dmc.com/FR/fr/products/mouline-light-effect     (Light Effects, art. 317W)
  https://www.dmc.com/FR/fr/products/mouline-satin            (Satin, art. 1008F)

Each code is a stranded number with the line's letter (C310 is 310 with sparkle), so its colour and name are the
stranded twin's (Blanc and Ecru are Étoile's; x5200 is B5200). A code with no stranded twin (Light Effects' E130,
E1010 …) is kept with its twin missing; the catalogue leaves it out until it has a colour of its own.

Save the pages first, then: python3 scripts/catalog/import-dmc-lines.py <etoile.html> <light-effect.html> <satin.html>
"""
import html, json, re, sys
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "src/core/catalog/data/dmc-lines.json"
DMC = Path(__file__).resolve().parents[2] / "src/core/catalog/data/dmc.json"
LINES = [("Étoile", "617"), ("Light Effects", "317W"), ("Satin", "1008F")]
OWN = {"BLANC": ("CBlanc", "White"), "ECRU": ("CEcru", "Ecru")}


def codes(page: str, art: str) -> list[str]:
    """The shades' product ids, in the page's order: the "content_ids" list of its view_item event."""
    t = html.unescape(Path(page).read_text())
    i = t.find('"content_ids":[')
    if i < 0:
        sys.exit(f"{page}: no content_ids")
    ids = json.loads(t[i + len('"content_ids":'): t.index("]", i) + 1])
    return [x.split("_", 1)[1] for x in ids if x.startswith(f"{art}-E_")]


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    stranded = {row[0] for row in json.loads(DMC.read_text())}
    out = []
    for (line, art), page in zip(LINES, sys.argv[1:]):
        rows = []
        for c in codes(page, art):
            code, twin = OWN.get(c, (c, "B5200" if c[1:] == "5200" else c[1:]))
            rows.append([code, twin] if twin in stranded else [code])
        out.append({"line": line, "art": art, "rows": rows})
        print(f"{line}: {len(rows)} shades, {sum(len(r) == 1 for r in rows)} without a stranded twin")
    OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
