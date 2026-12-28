"""Build the vehicle safety requirements of Annex II to Regulation (EU) 2019/2144.

Reads every consolidated version since application on 6 July 2022, from the
Publications Office. Writes src/lib/verification/vehicle-safety-data.js and stops
on any row, code or note it cannot explain. Usage: import.py [cache directory]
"""
import html, json, pathlib, re, sys, tempfile, time, urllib.parse, urllib.request
from xml.etree import ElementTree

ROOT = pathlib.Path(__file__).resolve().parents[2]
CACHE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(tempfile.mkdtemp())
COLUMNS = ["M1", "M2", "M3", "N1", "N2", "N3", "O1", "O2", "O3", "O4", "STU", "component"]
HEADER = ["Subject", "Regulatory acts", "Additional specific technical provisions", *COLUMNS[:10], "S T U", "Component"]
# Consolidated version -> act that changed Annex II on that day.
VERSIONS = [("20220706", "32019R2144"), ("20220905", "32022R1398"), ("20240707", "32023R2590"),
            ("20250901", "32025R1122"), ("20260107", "32024R2220"), ("20260802", None)]
# Sentences that fix those dates: application, or publication plus twenty days.
QUOTES = {"32019R2144": ["It shall apply from 6 July 2022"], "32022R1398": ["16.8.2022", "twentieth day following"],
          "32023R2590": ["It shall apply from 7 July 2024"], "32025R1122": ["12.8.2025", "twentieth day following"],
          "32024R2220": ["It shall apply from 7 January 2026"]}
# Every act that amends or corrects the Regulation, reviewed on 28 December 2026. The
# daily source check reports any other. R(03) is the only corrigendum in English.
REVIEWED_ACTS = ["32021R1243", "32021R1341", "32021R1958", "32022R0545", "32022R1398", "32023R2590", "32024R1689", "32024R2220", "32025R1122",
                 "32019R2144R(01)", "32019R2144R(02)", "32019R2144R(03)", "32019R2144R(04)", "32019R2144R(05)", "32019R2144R(06)"]
# Notes A to D: refusal of type-approval, then prohibition of registration or sale.
REFUSE = "Date for refusal to grant EU type-approval: "
PROHIBIT = ("Date for the prohibition of the registration of vehicles, as well as the placing on the market "
            "and entry into service of components and separate technical units: ")
DATES = {"A": (None, "6 July 2022"), "B": ("6 July 2022", "7 July 2024"),
         "C": ("7 July 2024", "7 July 2026"), "D": ("7 January 2026", "7 January 2029")}
CELL = re.compile(r"(A|B|C|D|X|IF)(?: \((\d+)\))?")


def fetch(celex):
    path = CACHE / (celex + ".html")
    if not path.exists():
        request = urllib.request.Request("https://publications.europa.eu/resource/celex/" + urllib.parse.quote(celex),
            headers={"Accept": "application/xhtml+xml", "Accept-Language": "eng",
                     "User-Agent": "TechCodex-source-check/0.2 (+https://techcodex.org)"})
        with urllib.request.urlopen(request, timeout=90) as reply:
            path.write_bytes(reply.read())
        time.sleep(1)
    return path.read_text(encoding="utf8")


def local(element):
    return element.tag.rsplit("}", 1)[-1] if isinstance(element.tag, str) else ""


def flat(element):
    text = " ".join("".join(element.itertext()).split())
    text = re.sub(r"[►▼][A-Z]\d*|◄", " ", text).replace("‐", "-").replace("‑", "-")
    return re.sub(r" ([.,;])", r"\1", re.sub(r"\s+", " ", text)).strip()


def annex(celex):
    """Return the rows and the numbered notes of Annex II."""
    entity = lambda m: m[0] if m[0] in ("&amp;", "&lt;", "&gt;", "&quot;", "&apos;") else html.unescape(m[0])
    root = ElementTree.fromstring(re.sub(r"<!DOCTYPE[^>]*>", "", re.sub(r"&\w+;", entity, fetch(celex))))
    inside, table = False, None
    for element in root.iter():
        if local(element) == "p" and re.fullmatch(r"ANNEX [IVX]+", flat(element)): inside = flat(element) == "ANNEX II"
        elif inside and local(element) == "table":
            table = element
            break
    nested = {id(tr) for td in table.iter() if local(td) == "td" for tr in td.iter() if local(tr) == "tr"}
    rows, notes, span = [], None, 0
    for tr in (e for e in table.iter() if local(e) == "tr" and id(e) not in nested):
        cells = [c for c in tr if local(c) in ("td", "th")]
        text = [flat(c) for c in cells]
        if len(cells) == 1:
            if text[0].startswith("(1) "): notes = text[0]
            else: assert not text[0] or text[0].startswith("Requirements concerning"), text
            continue
        if text == HEADER: continue
        if span > 0 and len(cells) == 14: text = [rows[-1]["subject"]] + text
        span = int(cells[0].get("rowspan", 1)) if len(cells) == 15 else span
        assert len(text) == 15, text
        code, name = re.fullmatch(r"([A-F]\d{1,2}) (.+)", text[0]).groups()
        for value in text[3:]: assert not value or CELL.fullmatch(value), (code, value)
        rows.append({"subject": text[0], "code": code, "name": name, "acts": text[1], "provision": text[2],
                     "cells": {c: v for c, v in zip(COLUMNS, text[3:]) if v}})
    body, _, legend = notes.partition("Notes to the table")
    # Some consolidated versions leave the legend out, so main() requires it in the
    # original act and in the latest version.
    legend = " ".join(legend.split())
    for letter, (refuse, prohibit) in DATES.items():
        words = letter + ": " + (REFUSE + refuse + " " if refuse else "") + PROHIBIT + prohibit
        assert not legend or words in legend, (celex, letter, legend)
    # Notes are numbered without gaps, so a number inside a note is not a new note.
    found, at, n = {}, 0, 1
    while (next_at := body.find(f"({n}) ", at)) >= 0:
        if n > 1: found[n - 1] = body[at:next_at].strip()
        at, n = next_at + len(f"({n}) "), n + 1
    found[n - 1] = body[at:].strip()
    return rows, found, bool(legend)


def main():
    for act, sentences in QUOTES.items():
        text = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", fetch(act).replace("</p>", " "))))
        for s in sentences: assert s in text, (act, s)
    records, notes, order, reworded = {}, {}, [], {}
    for version, act in VERSIONS:
        day, celex = f"{version[:4]}-{version[4:6]}-{version[6:]}", "02019R2144-" + version
        rows, found, legend = annex(celex)
        print(celex, "legend" if legend else "without legend")
        merged = {}
        for r in rows:
            acts = re.sub(r" \((?:7|8|9|10|11|13|14|15|16|17|20|22)\)", "", r["acts"])
            acts = re.sub(r" (?=UN Regulation No |(?:Commission )?(?:Delegated|Implementing) Regulation )(?<!Commission )", "; ", acts)
            part = {"acts": acts, "provision": r["provision"], "cells": r["cells"],
                    "actNotes": sorted({int(n) for n in re.findall(r" \((11|13|14|15|16)\)", r["acts"])})}
            merged.setdefault(r["code"], {"name": r["name"], "parts": []})["parts"].append(part)
        for code, now in merged.items():
            # E5 prints one line for light and one for heavy vehicles. Both have a unit code.
            columns = [c for p in now["parts"] for c in p["cells"]]
            twice = {c for c in columns if columns.count(c) > 1}
            assert not twice or (code, twice) == ("E5", {"STU"}), (code, twice)
            history = records.setdefault(code, {"name": now["name"], "states": []})
            assert history["name"].lower() == now["name"].lower(), (code, history["name"], now["name"])
            history["name"] = now["name"]
            if not history["states"] or history["states"][-1]["parts"] != now["parts"]:
                assert act, (code, version)
                history["states"].append({"from": day, "act": act, "celex": celex, "parts": now["parts"]})
        assert not set(records) - set(merged), (version, set(records) - set(merged))
        for n, text in found.items():
            if n in notes and notes[n] != text: reworded.setdefault(n, []).append({"until": day, "text": notes[n]})
            notes[n] = text
        order = list(merged)
    assert legend
    original = " ".join(flat(ElementTree.fromstring('<p>' + re.sub(r'<[^>]+>', ' ', re.sub(r'(?s)<head.*?</head>|&\\w+;', ' ', fetch("32019R2144"))) + '</p>')).split())
    for refuse, prohibit in DATES.values():
        assert (REFUSE + refuse + " " if refuse else "") + PROHIBIT + prohibit in original, prohibit
    used = {int(n) for r in records.values() for s in r["states"] for p in s["parts"]
            for v in p["cells"].values() for n in re.findall(r"\((\d+)\)", v)}
    print(len(records), "requirements,", sum(len(r["states"]) for r in records.values()), "states, cell notes", sorted(used))
    iso = lambda s: s and time.strftime("%Y-%m-%d", time.strptime(s, "%d %B %Y"))
    keep = used | {11, 13, 14, 15, 16, 19, 21}
    out = ["// Generated by scripts/vehicles/import.py from Annex II to Regulation (EU) 2019/2144. Do not edit.",
           "// A state applies from its date until the next one. Cells quote the printed code and note.",
           "export const DATES = " + json.dumps({k: {"typeApproval": iso(a), "registration": iso(b)} for k, (a, b) in DATES.items()}) + ";",
           "export const NOTES = " + json.dumps({n: notes[n] for n in sorted(keep)}, ensure_ascii=False, indent=2) + ";",
           "// Wording before a change. The until date is exclusive.",
           "export const EARLIER_NOTES = " + json.dumps({n: v for n, v in sorted(reworded.items()) if n in keep}, ensure_ascii=False) + ";",
           "export const requirements = ["]
    for code in order:
        r = records[code]
        out.append("  " + json.dumps({"code": code, "name": r["name"], "states": r["states"]}, ensure_ascii=False) + ",")
    (ROOT / "src/lib/verification/vehicle-safety-data.js").write_text("\n".join(out + ["];", ""]), encoding="utf8")


main()
