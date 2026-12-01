#!/usr/bin/env python3
"""
Fabrics (SPEC §15.69) → src/core/fabrics/data/fabrics.json, from two lists kept by hand in scripts/catalog/fabrics/:

- lines.csv — one row per article (a fabric of one count): maker, article, name, type (aida / evenweave / linen),
  count, material, the maker's colour numbers it comes in (space-separated), where it was read. From the makers'
  own pages (Zweigart: shop.zweigart.de); facts only.
- colours.csv — one row per maker's colour: maker, code, name, look, checked, note. The look is how the app draws it,
  always through DMC so the colour is the same as the floss: a DMC number ("3865"), a blend of DMC numbers in equal
  parts ("3865+Ecru"), or — only when no DMC fits — a hex ("#F0EADA"). Empty: not known yet (shown as such).
  `checked` = yes once compared with the real fabric. Makers publish no DMC equivalents: these are judgments.

Run: python3 scripts/catalog/import-fabrics.py
"""
import csv, json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent / "fabrics"
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "src/core/fabrics/data/fabrics.json"
DMC = {row[0] for row in json.load(open(ROOT / "src/core/catalog/data/dmc.json"))}
TYPES = {"aida", "evenweave", "linen"}
HEX = re.compile(r"^#[0-9A-Fa-f]{6}$")


def fail(msg):
    sys.exit(f"import-fabrics: {msg}")


def look(text, where):
    text = text.strip()
    if not text:
        return None
    if HEX.match(text):
        return text.upper()
    parts = [p.strip() for p in text.split("+")]
    for p in parts:
        if p not in DMC:
            fail(f"{where}: {p!r} is not a DMC number")
    if len(parts) > 3:
        fail(f"{where}: a blend of at most three")
    return parts


makers = {}
for r in csv.DictReader(open(HERE / "colours.csv")):
    m = makers.setdefault(r["maker"].strip(), {"colours": {}, "lines": []})
    code = r["code"].strip()
    if code in m["colours"]:
        fail(f"{r['maker']} {code} twice in colours.csv")
    m["colours"][code] = [code, r["name"].strip(), look(r["look"], f"{r['maker']} {code}"), r["checked"].strip().lower() == "yes"]

for r in csv.DictReader(open(HERE / "lines.csv")):
    maker = r["maker"].strip()
    m = makers.get(maker)
    if not m:
        fail(f"{maker}: no colours in colours.csv")
    if r["type"] not in TYPES:
        fail(f"{maker} {r['article']}: type {r['type']!r}")
    codes = r["colours"].split()
    for c in codes:
        if c not in m["colours"]:
            fail(f"{maker} {r['article']}: colour {c} missing from colours.csv")
    # by number, as a colour card lists them (the maker's shop lists them in no order)
    codes.sort(key=lambda c: (0, int(c), "") if c.isdigit() else (1, 0, c))
    m["lines"].append([r["article"].strip(), r["name"].strip(), r["type"], int(r["count"]), r["material"].strip(), codes])

out = [{"maker": name, "colours": list(m["colours"].values()), "lines": m["lines"]} for name, m in makers.items() if m["lines"]]
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
n = sum(len(m["lines"]) for m in out)
known = sum(1 for m in out for c in m["colours"] if c[2])
total = sum(len(m["colours"]) for m in out)
print(f"{OUT.relative_to(ROOT)}: {len(out)} makers, {n} articles, {known} of {total} colours with a look")
