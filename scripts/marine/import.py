"""Build the marine equipment items of Implementing Regulation (EU) 2026/1434.

Directive 2014/90/EU. Reads the English act from the Publications Office. Writes
src/lib/verification/marine-equipment-data.js, and the carriage and approval rules
to src/data/marine/conventions.json. Stops on any row it cannot explain.
Usage: import.py [cache directory]
"""
import html, json, pathlib, re, sys, tempfile, urllib.request
from xml.etree import ElementTree

ROOT = pathlib.Path(__file__).resolve().parents[2]
CACHE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(tempfile.mkdtemp())
ACT = "32026R1434"
# Acts under Directive 2014/90/EU that list or change requirements. The daily source
# check reports any later one, and any English corrigendum of the act.
REVIEWED_ACTS = ["32017R0306", "32018R0773", "32019R1397", "32020R1170", "32021R1158", "32022R1157", "32023R1667", "32024R1975", "32025R1533", "32026R1434"]
SECTIONS = {"1": "Life-saving appliances", "2": "Marine pollution prevention", "3": "Fire protection equipment", "4": "Navigation equipment", "5": "Radio-communication equipment",
            "6": "Equipment required under COLREG 72", "7": "Other safety equipment", "8": "Equipment under SOLAS Chapter II-1", "9": "Equipment not subject to MED certification"}
SECTION_NOTES = {"1": ["The latest available revision of IMO MSC.1/Circulars 1628, 1629, 1630, 1631, 1632 and 1633 – applicable for test reports at the time of testing - shall apply except when superseded by specific instruments."], "5": ["In case of conflicting requirements between IMO MSC/Circ.862 and the product testing standards, the IMO MSC/Circ.862 requirements shall take precedence.", "In case of conflicting conditions, requirements and tests between Table 5 and Table 6 of IEC 60945 and other listed standards (i.e. ETSI standards), the IEC 60945 conditions, requirements and tests shall take precedence."]}
QUOTES = ["22.7.2026", "This Regulation shall enter into force on the fortieth day following that of its publication",
          "may continue to be placed on the market and on board an EU ship until 4 September 2027", "may continue to be placed on the market and on board an EU ship until 23 September 2028",
          "(i) first installation of the equipment in its functional position on board an EU ship",
          "(iii) delivery of the equipment to the shipyard if such delivery takes place within 30 months before the first installation",
          "where columns 5 and 6 contain no date, that indicates that there has been no change in the testing standards"]
# Row labels that do not match the rows printed, and a year printed with two digits.
ODD_LABELS = {"MED/1.1": ["1 of 3", "2 of 2"]}
ODD_DATES = {"23.9.25": "2025-09-23"}
CODE = r"MED/(?:9/)?\d\.\d+[a-z]?"


def local(element):
    return element.tag.rsplit("}", 1)[-1] if isinstance(element.tag, str) else ""


def flat(element):
    text = " ".join("".join(element.itertext()).split()).replace("‐", "-").replace("‑", "-")
    return re.sub(r" ([.,;])(?= |$)", r"\1", text).strip()


def date(text):
    if text in ODD_DATES: return ODD_DATES[text]
    d, m, y = re.fullmatch(r"(\d{1,2})\.(\d{1,2})\.(\d{4})", text).groups()
    return f"{y}-{int(m):02}-{int(d):02}"


def read():
    path = CACHE / (ACT + ".html")
    if not path.exists():
        request = urllib.request.Request("https://publications.europa.eu/resource/celex/" + ACT, headers={"Accept": "application/xhtml+xml",
            "Accept-Language": "eng", "User-Agent": "TechCodex-source-check/0.2 (+https://techcodex.org)"})
        with urllib.request.urlopen(request, timeout=120) as reply: path.write_bytes(reply.read())
    text = re.sub(r"<!DOCTYPE[^>]*>", "", path.read_text(encoding="utf8"))
    return ElementTree.fromstring(re.sub(r"&(?!(?:amp|lt|gt|quot|apos);)\w+;", lambda m: html.unescape(m[0]), text))


def main():
    root = read()
    whole = flat(root)
    for q in QUOTES + [n for notes in SECTION_NOTES.values() for n in notes]: assert q in whole, q
    for n, title in SECTIONS.items(): assert title in whole, title
    nested = {id(tr) for td in root.iter() if local(td) == "td" for tr in td.iter() if local(tr) == "tr"}
    in_table = {id(x) for t in root.iter() if local(t) == "table" for x in t.iter()}
    items, gone, rules, last = {}, {}, {}, None

    def leave(code, text):
        assert code not in gone, code
        targets = re.findall(CODE, text.split("oved to", 1)[1]) if "oved to" in text else re.findall(CODE, text[len("Item " + code):])
        gone[code] = {"text": text, "to": [t for t in dict.fromkeys(targets) if t != code]}

    for e in root.iter():
        if local(e) == "p" and id(e) not in in_table:
            text = flat(e)
            m = re.match(r"(?:Item )?(" + CODE + r")\b", text)
            if m:
                assert re.search(r"moved|deleted|left blank|included in", text), text
                leave(m[1], text)
        if local(e) != "tr" or id(e) in nested: continue
        cells = [flat(c) for c in e if local(c) in ("td", "th")]
        m = re.match(r"(" + CODE + r") (.*)", cells[0]) if cells else None
        if m and len(cells) == 2:
            assert re.match(r"Moved to|Deleted|.*left blank", cells[1]), cells
            leave(m[1], cells[0] + ": " + cells[1])
        elif m:
            code, rest = m.groups()
            assert len(cells) in (3, 6), cells
            label = re.search(r"\s*\(?Row ?(\d+) ?of ?(\d+)\)?", rest)
            printed = f"{label[1]} of {label[2]}" if label else None
            remark = ""
            if label: rest, remark = rest[:label.start()], rest[label.end():]
            remark = " ".join([*re.findall(r"\(?New item inserted.*", rest, re.I), remark.replace("(NEW ROW)", "")]).strip()
            rest = re.sub(r"\(?New item inserted.*", "", rest, flags=re.I).replace("(NEW ROW)", "").strip()
            name, _, note = rest.partition(" Note")
            item = items.setdefault(code, {"code": code, "rows": []})
            row = {"n": len(item["rows"]) + 1, "name": re.sub(r"\s*:?\s*$", "", name), "note": ("Note" + note).strip() if note else ""}
            # Name, note and remark together must hold every word of the printed cell.
            bag = lambda t: sorted(re.findall(r"\w+", t))
            cell = re.sub(r"\(?Row ?\d+ ?of ?\d+\)?", " ", cells[0][len(code):]).replace("(NEW ROW)", "")
            assert bag(cell) == bag(" ".join([row["name"], row["note"], remark])), cells[0]
            if len(cells) == 6:
                first, end = cells[4], re.fullmatch(r"(\S+) \((i{1,3})\)", cells[5]) if cells[5] else None
                assert not cells[5] or end, cells
                modules = cells[3]
                refer = re.fullmatch(r"For new certificates refer to item (MED/\S+)", modules)
                if refer: row["refer"] = refer[1]
                elif not modules or set(re.sub(r"Scheme [AB]:", "", modules).split()) - {"B+D", "B+E", "B+F", "G"}: raise SystemExit(f"Modules {code} {modules!r}")
                row |= {"first": date(first) if first else None, "last": date(end[1]) if end else None, "meaning": end[2] if end else None, "modules": modules}
            row["tests"] = re.sub(r"^Testing standards(?: |$)", "", cells[2])
            if remark: row["remark"] = remark
            item["rows"].append(row)
            item.setdefault("labels", []).append(printed)
            rules.setdefault(code, []).append([cells[1]])
            last = code
        elif len(cells) == 1 and last and cells[0].startswith("Carriage and performance requirements"):
            rules[last][-1].append(cells[0])
            assert len(rules[last][-1]) == 2, last
        elif last and len(cells) == 1: raise SystemExit("Unread row after " + last + ": " + cells[0][:200])
    for code, item in items.items():
        labels, n = item.pop("labels"), len(item["rows"])
        ok = labels == [f"{i + 1} of {n}" for i in range(n)] or labels == [None] * n or labels == ODD_LABELS.get(code)
        assert ok, (code, labels)
        assert code not in gone, code
        # The item takes the name of its last full row. A row keeps its own where it differs.
        full = [r for r in item["rows"] if "refer" not in r][-1]
        item["name"], item["note"] = full["name"], full["note"]
        for r in item["rows"]:
            for key in ("name", "note"):
                if r[key] == item[key]: del r[key]
        items[code] = item = {k: item[k] for k in ("code", "name", "note", "rows")}
        starts = [r.get("first") or "" for r in item["rows"]]
        ends = [r.get("last") or "9" for r in item["rows"]]
        # Some rows of section 5 print no first date between dated rows, and MED/5.1 a shorter
        # end date in its second row. The rule reads each row on its own.
        if [s for s in starts if s] != sorted(s for s in starts if s): raise SystemExit(f"Order {code} {starts}")
    unresolved = {t for g in gone.values() for t in g["to"]} - set(items) - set(gone)
    print(len(items), "items,", sum(len(i["rows"]) for i in items.values()), "rows,", len(gone), "former items, unresolved targets", sorted(unresolved))
    line = lambda x: json.dumps(x, ensure_ascii=False)
    (ROOT / "src/lib/verification/marine-equipment-data.js").write_text("\n".join([
        "// Generated by scripts/marine/import.py from Implementing Regulation (EU) 2026/1434. Do not edit.",
        "// first: first placing on the market. last: last placing on board, that day included. null: no date printed.",
        "export const SECTIONS = " + line(SECTIONS) + ";", "export const SECTION_NOTES = " + line(SECTION_NOTES) + ";", "export const FORMER = " + json.dumps(gone, ensure_ascii=False, indent=1) + ";",
        "export const items = [", *("  " + line(i) + "," for i in items.values()), "];", ""]), encoding="utf8")
    target = ROOT / "src/data/marine/conventions.json"
    target.parent.mkdir(exist_ok=True)
    target.write_text("{\n" + ",\n".join(line(k) + ": " + line(v) for k, v in rules.items()) + "\n}\n", encoding="utf8")


main()
