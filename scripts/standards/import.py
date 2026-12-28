"""Build the lists of harmonised standards that one decision and its amendments carry.

atex: Directive 2014/34/EU, Implementing Decision (EU) 2022/1668.
pressure: Directive 2014/68/EU, Implementing Decision (EU) 2025/165.
Reads the acts as published. Deletions and insertions follow from their numbered
points. Where consolidated versions exist, every one must match. Writes
src/lib/verification/{atex,pressure}-standards-data.js and stops on anything it
cannot explain. Usage: import.py [cache directory]
"""
import html, json, pathlib, re, sys, tempfile, time, urllib.parse, urllib.request
from xml.etree import ElementTree

ROOT = pathlib.Path(__file__).resolve().parents[2]
CACHE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(tempfile.mkdtemp())
# Act: day of effect. The base decision on pressure equipment entered into force on the
# day after publication, all others on the day of publication.
LISTS = {
    "atex": {"base": "32022D1668", "from": "2022-09-29", "published": "29.9.2022", "force": "on the day of its publication", "rows": (91, {"II": 9}),
        "amendments": {"32023D0601": "2023-03-17", "32023D1587": "2023-08-02", "32025D0597": "2025-04-01", "32025D1810": "2025-09-12", "32026D0082": "2026-01-14",
                       "32026D0989": "2026-05-05", "32026D1967": "2026-09-04", "32026D2480": "2026-11-10"},
        "consolidated": ["20230317", "20230802", "20240917", "20250202", "20250401", "20250912", "20260114", "20260505", "20261001", "20261110"],
        # The corrigendum replaces the printed form of one reference.
        "corrected": {"28a": ("EN 14373:2021/A1:2025", "EN 14373:2021+A1:2025", "32025D1810R(01)")}},
    "pressure": {"base": "32025D0165", "from": "2025-02-01", "published": "31.1.2025", "force": "on the day following that of its publication", "rows": (195, {"II": 7, "III": 3}),
        "amendments": {"32026D0079": "2026-01-13", "32026D2211": "2026-10-02"}, "consolidated": ["20260113", "20261002", "20280402"], "corrected": {}},
}
REF = r"EN (?:ISO/IEC |ISO |IEC )?\d+(?:-\d+)*:\d{4}(?:\+A\d+:\d{4})*(?:/(?:AC|A)\d*:\d{4}(?:-\d{2})?)*"
LABEL = re.compile(r"[‘']?(\d+[a-z]?)\.")
MONTHS = "January February March April May June July August September October November December".split()


def fetch(celex):
    path = CACHE / (celex + ".html")
    if not path.exists():
        request = urllib.request.Request("https://publications.europa.eu/resource/celex/" + urllib.parse.quote(celex), headers={"Accept": "application/xhtml+xml",
            "Accept-Language": "eng", "User-Agent": "TechCodex-source-check/0.2 (+https://techcodex.org)"})
        with urllib.request.urlopen(request, timeout=90) as reply: path.write_bytes(reply.read())
        time.sleep(1)
    text = re.sub(r"<!DOCTYPE[^>]*>", "", path.read_text(encoding="utf8"))
    return ElementTree.fromstring(re.sub(r"&(?!(?:amp|lt|gt|quot|apos);)\w+;", lambda m: html.unescape(m[0]), text))


def local(element):
    return element.tag.rsplit("}", 1)[-1] if isinstance(element.tag, str) else ""


def flat(element):
    text = " ".join("".join(element.itertext()).split())
    text = re.sub(r"[►▼][A-Z]\d* ?| ?◄", "", text).replace("‐", "-").replace("‑", "-")
    return re.sub(r" ([.,;])", r"\1", text).strip()


def iso(day, month, year):
    return f"{year}-{MONTHS.index(month) + 1 if month in MONTHS else int(month):02}-{int(day):02}"


def entry(text):
    """(reference, amendments, notices) from the text of one row."""
    body, *notices = re.split(r"\b(?:Restriction|Notice|Warning) ?\d*: ?", text)
    refs = re.findall(REF, body)
    first = refs[0]
    assert body.lstrip("‘").startswith(first), text
    # Later references in the cell are amendments of the same edition.
    number = lambda r: re.search(r"\d+(?:-\d+)*:\d{4}", r)[0]
    rest = [r for r in refs[1:] if "/A" in r]
    assert all(number(r) == number(first) for r in rest), text
    assert not re.search(r"EN [\w/ ]*\d+(?:-\d+)*:\d{4}", re.sub(REF, "", body)), text
    return first, tuple(rest), tuple(n.strip(" ’.;") + "." for n in notices)


def tables(root):
    """Outer rows in document order, as (annex, cells)."""
    nested = {id(tr) for td in root.iter() if local(td) == "td" for tr in td.iter() if local(tr) == "tr"}
    annex, result = None, []
    for e in root.iter():
        if local(e) == "p" and (m := re.fullmatch(r"ANNEX ?(I{0,3})", flat(e))): annex = m[1] or "I"
        elif local(e) == "tr" and annex and id(e) not in nested: result.append((annex, [flat(c) for c in e if local(c) in ("td", "th")]))
    return result


def annexes(celex):
    """Annex -> label -> (entry, withdrawal date)."""
    result, last = {}, None
    for annex, cells in tables(fetch(celex)):
        if len(cells) >= 2 and (m := LABEL.fullmatch(cells[0])):
            rows = result.setdefault(annex, {})
            assert m[1] not in rows, (celex, annex, m[1])
            withdrawal = iso(*re.fullmatch(r"(\d+)\.(\d+)\.(\d{4})", cells[2]).groups()) if len(cells) > 2 else None
            assert (annex != "I") == bool(withdrawal), (celex, cells)
            rows[m[1]] = (entry(cells[1]), withdrawal)
            last = (rows, m[1], cells[1])
        elif last and len(cells) == 2 and not cells[0] and cells[1].startswith("Restriction:"):
            # A restriction can stand in a line of its own under its reference.
            rows, label, text = last
            rows[label] = (entry(text + " " + cells[1]), rows[label][1])
        elif result and any(re.search(REF, c) for c in cells): raise SystemExit(f"Unread row in {celex}: {cells}")
    return result


def amendment(celex, day):
    """Deleted labels with their dates, and inserted rows, from an amending act."""
    root = fetch(celex)
    whole = flat(root)
    assert "shall enter into force on the day of its publication in the Official Journal" in whole and ".".join(str(int(x)) for x in reversed(day.split("-"))) in whole, celex
    deferred = {}
    for points, d, m, y in re.findall(r"Points? ([\d(), and]+) of (?:the Annex|Annex I)(?: to this Decision)? shall apply from (\d+) (\w+) (\d{4})", whole):
        for p in re.findall(r"\d+", points): deferred[p] = iso(d, m, y)
    assert deferred, celex
    deleted, inserted, points_read = {}, {}, set()
    for annex, cells in tables(root):
        # Points are outer rows. The rows that a point inserts are nested in it.
        if len(cells) != 2 or not (m := re.fullmatch(r"\((\d+)\)", cells[0])): continue
        point, text = m[1], cells[1]
        if m := re.match(r"[Rr]ows? (.+?) (?:is|are) deleted", text):
            for label in re.findall(r"\d+[a-z]?", m[1]):
                assert label not in deleted, (celex, label)
                deleted[label] = deferred.get(point, day)
            points_read.add(point)
        else:
            assert re.match(r"the following rows? (?:\d+[a-z]? )?(?:is|are) (?:inserted|added)", text), (celex, text)
            for label, body in re.findall(r"(?:^|[‘ ’])(\d+[a-z]?)\. (EN .+?)(?=[’;. ]*(?:‘?\d+[a-z]?\. EN )|$)", re.split(r"(?:inserted|added)(?: in sequential order)? ?[:;]", text, maxsplit=1)[1]):
                assert label not in inserted, (celex, label)
                inserted[label] = entry(body.strip(" ’;.‘"))
    # Every reference printed in an inserting point must have been read.
    printed = {r for _, cells in tables(root) if len(cells) == 2 and "following row" in cells[1] for r in re.findall(REF, cells[1])}
    read = {r for e in inserted.values() for r in (e[0], *e[1])} | {r for e in inserted.values() for n in e[2] for r in re.findall(REF, n)}
    assert printed == read, (celex, printed ^ read)
    assert set(deferred) == points_read, (celex, deferred)
    return deleted, inserted


def build(name, spec):
    whole = flat(fetch(spec["base"]))
    assert spec["published"] in whole and "This Decision shall enter into force " + spec["force"] in whole
    base = annexes(spec["base"])
    count, others = spec["rows"]
    assert len(base["I"]) == count and {k: len(v) for k, v in base.items() if k != "I"} == others, {k: len(v) for k, v in base.items()}
    records, live = [], {}

    def add(e, annex, row, start, act):
        record = {"entry": e, "annex": annex, "row": row, "from": start, "addedBy": act, "until": None, "endedBy": None, "shownIn": act}
        records.append(record)
        return record

    for row, (e, _) in base["I"].items(): live[row] = add(e, "I", row, spec["from"], spec["base"])
    for annex in others:
        for row, (e, withdrawal) in base[annex].items():
            r = add(e, annex, row, spec["from"], spec["base"])
            r["until"], r["endedBy"] = withdrawal, spec["base"]
    for act, day in spec["amendments"].items():
        deleted, inserted = amendment(act, day)
        for row, end in deleted.items():
            assert live[row]["until"] is None and end > day, (act, row)
            live[row]["until"], live[row]["endedBy"] = end, act
        for row, e in inserted.items():
            assert row not in live, (act, row)
            if row in spec["corrected"]:
                printed, right, corrigendum = spec["corrected"][row]
                assert e[0] == printed and right in flat(fetch(corrigendum)), row
                e = (right, e[1], e[2])
            live[row] = add(e, "I", row, day, act)
            if row in spec["corrected"]: live[row]["shownIn"] = corrigendum
        print(name, act, "deletes", len(deleted), "adds", len(inserted))
    for version in spec["consolidated"]:
        day = f"{version[:4]}-{version[4:6]}-{version[6:]}"
        shown = {row: e for row, (e, _) in annexes("0" + spec["base"][1:] + "-" + version)["I"].items()}
        mine = {row: r["entry"] for row, r in live.items() if r["from"] <= day and (not r["until"] or r["until"] > day)}
        # Until the version of 14 January 2026 the text before the corrigendum was shown.
        for row, (printed, right, _) in spec["corrected"].items():
            if row in shown and shown[row][0] == printed: shown[row] = (right, *shown[row][1:])
        assert shown == mine, (version, {k: (shown.get(k), mine.get(k)) for k in shown.keys() | mine.keys() if shown.get(k) != mine.get(k)})
    keys = [(r["entry"][:2], r["from"]) for r in records]
    assert len(keys) == len(set(keys))
    records.sort(key=lambda r: ([int(n) for n in re.findall(r"\d+", r["entry"][0])], r["from"]))
    lines = []
    for r in records:
        reference, amendments, notices = r["entry"]
        item = {"reference": reference, "publishedWith": list(amendments), "restrictions": list(notices), "from": r["from"], "addedBy": r["addedBy"],
                "until": r["until"], "endedBy": r["endedBy"], "shown": [[r["from"], r["shownIn"], "Annex " + r["annex"] + ", row " + r["row"]]]}
        lines.append("  " + json.dumps({k: v for k, v in item.items() if v}, ensure_ascii=False, separators=(",", ":")) + ",")
    (ROOT / f"src/lib/verification/{name}-standards-data.js").write_text(
        "// Generated by scripts/standards/import.py from the Publications Office. Do not edit.\nexport const data = [\n" + "\n".join(lines) + "\n];\n", encoding="utf8")
    print(name, len(records), "periods,", sum(1 for r in records if r["until"]), "with an end date,", sum(1 for r in records if r["entry"][2]), "with a notice,", len(spec["consolidated"]), "consolidated versions matched")


for name, spec in LISTS.items(): build(name, spec)
