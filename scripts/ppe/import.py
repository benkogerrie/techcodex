"""Build the list of harmonised standards for personal protective equipment.

Regulation (EU) 2016/425. Two decisions carry the list: (EU) 2023/941 until
16 June 2026 and (EU) 2026/1279 since then. Each also has an Annex II with
references that stay valid until a withdrawal date. Texts come from the
Publications Office. Writes src/lib/verification/ppe-standards-data.js and stops
on any row it cannot explain. Usage: import.py [cache directory]
"""
import html, json, pathlib, re, sys, tempfile, time, urllib.parse, urllib.request
from xml.etree import ElementTree

ROOT = pathlib.Path(__file__).resolve().parents[2]
CACHE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(tempfile.mkdtemp())
OLD, NEW = "32023D0941", "32026D1279"
OLD_FROM, NEW_FROM = "2023-05-11", "2026-06-16"
# Publication in the Official Journal, read from each act.
ACTS = {OLD: OLD_FROM, "32023D2752": "2023-12-11", "32024D2599": "2024-10-08", "32025D0286": "2025-02-14",
        "32025D0895": "2025-05-16", NEW: NEW_FROM, "32026D1971": "2026-09-04", "32026D2505": "2026-11-13"}
# Consolidated versions of (EU) 2023/941 in which Annex I changed while the decision
# was in force: the act that added rows, and rows deleted with date and act.
OLD_STATES = [
    ("20231211", "32023D2752", {}),
    ("20241008", "32024D2599", {}),
    ("20250214", "32025D0286", {}),
    ("20250611", "32025D0895", {"84": ("2025-06-11", "32023D2752"), "189.I": ("2025-05-16", "32025D0895")}),
    ("20251111", None, {"14": ("2025-11-11", "32025D0286")}),
    ("20260408", None, dict.fromkeys(["35", "54", "108", "139", "182", "183", "184"], ("2026-04-08", "32024D2599"))),
]
# Sentences in the acts that fix those dates.
QUOTES = {
    OLD: ["11.5.2023"],
    "32023D2752": ["11.12.2023", "Point (3) of the Annex shall apply from 11 June 2025", "(3) entry 84 is deleted"],
    "32024D2599": ["8.10.2024", "point 1 of Annex I to this Decision shall apply from 8 April 2026", "(1) rows 35, 54, 108, 139, 182, 183 and 184 are deleted"],
    "32025D0286": ["14.2.2025", "point (1) of the Annex to this Decision shall apply from 11 November 2025", "(1) row 14 is deleted"],
    "32025D0895": ["16.5.2025", "(3) row 189.I is replaced by the following"],
    NEW: ["16.6.2026", "Implementing Decision (EU) 2023/941 is repealed. However, it shall continue to apply in respect of the references to harmonised standards listed in Annex II"],
    "32026D1971": ["4.9.2026", "(1) rows 6, 7, 8, 10, 18, 173 and 175 are deleted", "rows 13 and 14 are replaced by the following"],
    "32026D2505": ["13.11.2026", "Point (1) of Annex I shall apply from 4 March 2028", "It shall apply from 4 September 2026"],
}
REF = re.compile(r"EN (?:ISO/IEC |ISO |IEC )?\d+(?:-\d+)*:\d{4}(?:\+A\d+:\d{4})*(?:/(?:AC|A)\d*:\d{4}(?:-\d{2})?)*")
LABEL = re.compile(r"(\d+(?:\.I|[–-]?[a-z]+)?)\.?")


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


def clean(value):
    text = html.unescape(re.sub(r"<[^>]+>", "", value))
    text = re.sub(r"►[A-Z]\d*|◄", " ", text)
    return re.sub(r" ([.,;])", r"\1", re.sub(r"\s+", " ", text)).strip()


def local(element):
    return element.tag.rsplit("}", 1)[-1] if isinstance(element.tag, str) else ""


def flat(element):
    text = " ".join("".join(element.itertext()).split())
    return re.sub(r" ([.,;])", r"\1", re.sub(r"►[A-Z]\d* ?| ?◄", "", text)).strip()


def annexes(text):
    """Return rows of Annex I and II: label -> (reference, amendments, notices, withdrawal).

    Notices can hold nested tables, so only cells of the outer rows are split."""
    entity = lambda m: m[0] if m[0] in ("&amp;", "&lt;", "&gt;", "&quot;", "&apos;") else html.unescape(m[0])
    root = ElementTree.fromstring(re.sub(r"<!DOCTYPE[^>]*>", "", re.sub(r"&\w+;", entity, text)))
    result, annex = {"I": {}, "II": {}}, None
    nested = {id(tr) for td in root.iter() if local(td) == "td" for tr in td.iter() if local(tr) == "tr"}
    for element in root.iter():
        if local(element) == "p":
            heading = re.fullmatch(r"ANNEX (II?)", flat(element))
            if heading: annex = heading[1]
        elif local(element) == "tr" and annex and id(element) not in nested:
            cells = [[t for t in (flat(p) for p in td.iter() if local(p) == "p") if t] for td in element if local(td) == "td"]
            if len(cells) < 2 or not cells[0] or not LABEL.fullmatch(cells[0][0]): continue
            label = LABEL.fullmatch(cells[0][0])[1].replace("–", "-")
            reference, amendments, notices = None, [], []
            for p in cells[1]:
                if REF.fullmatch(p):
                    if reference is None: reference = p
                    else: amendments.append(p)
                elif re.match(r"(?:Notice|Restriction|Warning)\b", p): notices.append(re.sub(r"^(?:Notice|Restriction) ?\d*:", "", p).strip())
                elif re.match(r"EN ", p): raise SystemExit(f"Unread reference in Annex {annex} {label}: {p}")
                elif notices: notices[-1] += " " + p
            assert reference, (annex, label, cells)
            withdrawal = None
            if annex == "II":
                d, m, y = re.fullmatch(r"(\d{1,2})\.(\d{1,2})\.(\d{4})", cells[2][0]).groups()
                withdrawal = f"{y}-{int(m):02}-{int(d):02}"
            assert label not in result[annex], (annex, label)
            result[annex][label] = (reference, tuple(amendments), tuple(n.strip() for n in notices), withdrawal)
    return result


def main():
    plain = {act: clean(re.sub(r"</p>", " ", fetch(act))) for act in ACTS}
    for act, sentences in QUOTES.items():
        for s in sentences: assert s in plain[act], (act, s)
    segments = []  # One entry per reference, place and period.

    def add(entry, annex, row, start, act, shown):
        segment = {"key": entry[:3], "annex": annex, "row": row, "from": start, "addedBy": act, "shown": shown, "until": None, "endedBy": None}
        segments.append(segment)
        return segment

    # (EU) 2023/941, Annex I.
    base = annexes(fetch(OLD))
    live = {row: add(e, "I", row, OLD_FROM, OLD, OLD) for row, e in base["I"].items()}
    current = base["I"]
    for version, act, removed in OLD_STATES:
        celex = "02023D0941-" + version
        now, removed = annexes(fetch(celex))["I"], dict(removed)
        for row in [r for r in live if now.get(r) != current[r]]:
            live[row]["until"], live[row]["endedBy"] = removed.pop(row)
            del live[row]
        assert not removed, (version, removed)
        for row in [r for r in now if r not in live]:
            assert act and now[row][0] in plain[act], (version, row)
            live[row] = add(now[row], "I", row, ACTS[act], act, celex)
        current = now
    # (EU) 2023/941, Annex II, with the dates extended by (EU) 2024/2599.
    extended = annexes(fetch("02023D0941-20250214"))["II"]
    assert extended.keys() == base["II"].keys()
    correction = clean(re.sub(r"</p>", " ", fetch("32024D2599R(01)")))
    assert "8.11.2024" in correction and "15 EN 379:2003+A1:2009" in correction
    for row, e in base["II"].items():
        first = add(e, "II", row, OLD_FROM, OLD, OLD)
        later = extended[row]
        assert later[:3] == e[:3]
        if later[3] == e[3]: first["until"], first["endedBy"] = e[3], OLD
        else:
            assert row in {"2", "3", "4", "5", "15", "16"}, row
            start, act = ("2024-11-08", "32024D2599R(01)") if row == "15" else ("2024-10-08", "32024D2599")
            assert start < e[3] < later[3]
            first["until"], first["endedBy"] = start, act
            second = add(later, "II", row, start, act, "02023D0941-20250214" if row == "15" else "02023D0941-20241008")
            second["until"], second["endedBy"] = later[3], act
    # (EU) 2026/1279 replaces the list. Everything left must reappear in it.
    fresh = annexes(fetch(NEW))
    renewed = {e[:3] for e in fresh["I"].values()} | {e[:3] for e in fresh["II"].values()}
    for segment in live.values():
        # Only the wording "basic" or "essential" requirement changed in a few notices.
        reference, amendments, notices = segment["key"]
        assert {segment["key"], (reference, amendments, tuple(n.replace("the basic health", "the essential health") for n in notices))} & renewed, segment["key"]
        segment["until"], segment["endedBy"] = NEW_FROM, NEW
    changed = annexes(fetch("02026D1279-20260904"))
    in_new = {row: add(e, "I", row, NEW_FROM, NEW, NEW) for row, e in fresh["I"].items()}
    # (EU) 2026/2505 defers these deletions to 4 March 2028, with effect from the start.
    for row in ["6", "7", "8", "10", "18", "173", "175"]:
        in_new[row]["until"], in_new[row]["endedBy"] = "2028-03-04", "32026D2505"
    added = [r for r in changed["I"] if r not in fresh["I"]]
    assert sorted(added) == sorted(["39a", "173a", "175a", "200a"]), added
    assert all(changed["I"][r] == fresh["I"][r] for r in changed["I"] if r in fresh["I"])
    for row in added:
        assert changed["I"][row][0] in plain["32026D1971"]
        add(changed["I"][row], "I", row, "2026-09-04", "32026D1971", "02026D1279-20260904")
    for row, e in fresh["II"].items():
        first, later = add(e, "II", row, NEW_FROM, NEW, NEW), changed["II"].get(row, e)
        assert later[:3] == e[:3]
        if later[3] == e[3]: first["until"], first["endedBy"] = e[3], NEW
        else:
            assert row in {"13", "14"}, row
            first["until"], first["endedBy"] = "2026-09-04", "32026D1971"
            second = add(later, "II", row, "2026-09-04", "32026D1971", "02026D1279-20260904")
            second["until"], second["endedBy"] = later[3], "32026D1971"

    # Join segments of the same citation that follow each other without a gap.
    records = []
    for s in sorted(segments, key=lambda s: s["from"]):
        place = [s["from"], s["shown"], "Annex " + s["annex"] + ", row " + s["row"]]
        same = next((r for r in records if r["key"] == s["key"] and r["until"] == s["from"]), None)
        if same:
            same["shown"].append(place)
            same["until"], same["endedBy"] = s["until"], s["endedBy"]
        else:
            assert not any(r["key"] == s["key"] and (r["until"] is None or r["until"] > s["from"]) for r in records), ("overlap", s)
            records.append({**{k: s[k] for k in ("key", "from", "addedBy", "until", "endedBy")}, "shown": [place]})
    number = lambda r: [int(n) for n in re.findall(r"\d+", r["key"][0])]
    records.sort(key=lambda r: (number(r), r["from"]))
    lines = []
    for r in records:
        reference, amendments, notices = r["key"]
        item = {"reference": reference, "publishedWith": list(amendments), "restrictions": list(notices), "from": r["from"],
                "addedBy": r["addedBy"], "until": r["until"], "endedBy": r["endedBy"], "shown": r["shown"]}
        lines.append("  " + json.dumps({k: v for k, v in item.items() if v}, ensure_ascii=False, separators=(",", ":")) + ",")
    (ROOT / "src/lib/verification/ppe-standards-data.js").write_text(
        "// Generated by scripts/ppe/import.py from the Publications Office. Do not edit.\nexport const data = [\n" + "\n".join(lines) + "\n];\n", encoding="utf8")
    print(len(records), "periods,", len({r["key"][0] for r in records}), "references,", len(fresh["I"]), "+", len(fresh["II"]), "rows on", NEW_FROM + ",",
          sum(1 for r in records if r["key"][2]), "with a notice,", sum(1 for r in records if not r["until"]), "without an end date")


main()
