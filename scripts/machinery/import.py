"""Build the Directive 2006/42/EC list of harmonised machinery standards.

Downloads Implementing Decision (EU) 2023/1586, every consolidated version and
every amending decision from the Publications Office. Derives when each row of
Annex I was listed. Writes src/lib/verification/machinery-standards-data.js.
Any unexplained change stops the build. Usage: import.py [cache directory]
"""
import html, json, pathlib, re, sys, tempfile, time, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
CACHE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(tempfile.mkdtemp())
BASE = "32023D1586"
REPEAL = ("2027-01-20", "32026D2015")
# Consolidated versions, and the date each amending decision was published.
STATES = ["2023-08-02", "2024-04-30", "2024-05-15", "2024-09-16", "2025-08-14",
          "2025-11-15", "2026-03-16", "2026-05-15", "2026-09-07"]
ACTS = {"32024D1256": "2024-04-30", "32024D1329": "2024-05-15", "32024D2408": "2024-09-16",
        "32025D1740": "2025-08-14", "32026D0080": "2026-01-13", "32026D0546": "2026-03-13", "32026D2015": "2026-09-07"}
# Two consolidated versions combine acts with different dates. Each row below was
# read in the act itself. A new or missing row stops the build.
M3, M5, M6 = "32024D2408", "32026D0080", "32026D0546"
ADDED_LATER = {"2026-03-16": M5, "2026-05-15": M6}
REMOVED_LATER = {
    "2026-03-16": {**dict.fromkeys(["132", "182", "423", "514"], ("2026-03-16", M3)), "622": (ACTS[M5], M5)},
    "2026-05-15": {**dict.fromkeys(["24", "126"], (ACTS[M6], M6)), "495": ("2026-05-15", "32024D1329")},
}
# Deletions that take effect on the day of a consolidated version.
REMOVED_BY = {"2024-04-30": "32024D1256", "2024-05-15": "32024D1329", "2025-11-15": "32024D1329",
              "2026-09-07": "32026D2015"}


def fetch(celex):
    path = CACHE / (celex + ".html")
    if not path.exists():
        request = urllib.request.Request("https://publications.europa.eu/resource/celex/" + celex,
            headers={"Accept": "application/xhtml+xml", "Accept-Language": "eng",
                     "User-Agent": "TechCodex-source-check/0.2 (+https://techcodex.org)"})
        with urllib.request.urlopen(request, timeout=90) as reply:
            path.write_bytes(reply.read())
        time.sleep(1)
    return path.read_text(encoding="utf8")


def clean(value):
    text = html.unescape(re.sub(r"<[^>]+>", "", value))
    text = re.sub(r"►[A-Z]\d*|◄", " ", text)  # Inline amendment markers.
    return re.sub(r" ([.,;])", r"\1", re.sub(r"\s+", " ", text)).strip()


REF = re.compile(r"EN (?:ISO/IEC |ISO/ASTM |ISO |IEC )?\d+(?:-\d+)*(?::\d{4})?(?:\+A\d+:\d{4})*(?:/(?:AC|A)\d*:\d{4}(?:-\d{2})?(?:\+A\d+:\d{4})*)*")


def rows(text):
    start = re.search(r">\s*ANNEX I\s*<", text).start()
    annex = text[start:re.search(r">\s*ANNEX II\s*<", text).start()]
    two, three = (re.search(name, annex).start() for name in ("B-TYPE STANDARDS", "C-TYPE STANDARDS"))
    result = {}
    for kind, part in (("A", annex[:two]), ("B", annex[two:three]), ("C", annex[three:])):
        paragraphs = [clean(p) for p in re.findall(r"<p[^>]*>(.*?)</p>", part, re.S)]
        single = [p for p in paragraphs if p.startswith("EN ISO 12100:2010,")]
        if kind == "A" and single:
            result["A", "Part One"] = ("EN ISO 12100:2010", (), ())
            continue
        current = None
        for p in paragraphs:
            label = re.fullmatch(r"(\d+(?: ?[–-] ?)?[a-z]*)\.", p)
            if label:
                current = re.sub(r" ?– ?| - ", "-", label[1])  # Rows 5a and 5-a are different rows.
                assert (kind, current) not in result, (kind, current)
                result[kind, current] = [None, [], []]
            elif current is None or not p or re.match(r"▼|—", p):
                continue
            elif REF.fullmatch(p):
                entry = result[kind, current]
                if entry[0] is None: entry[0] = p
                else: entry[1].append(p)
            elif re.match(r"Restriction", p):
                result[kind, current][2].append(re.sub(r"^Restriction ?\d*: ?", "", p))
            elif result[kind, current][2]:
                result[kind, current][2][-1] += " " + p
            elif re.match(r"EN ", p):
                raise SystemExit(f"Unread reference in {kind} {current}: {p}")
    for key, entry in result.items():
        assert entry[0], ("no reference", key)
        result[key] = (entry[0], tuple(entry[1]), tuple(entry[2]))
    return result


def main():
    versions = [rows(fetch(BASE if d == STATES[0] else "02023D1586-" + d.replace("-", ""))) for d in STATES]
    acts = {act: clean(re.sub(r"</p>", " ", fetch(act))) for act in ACTS}
    # (EU) 2026/546, Article 2, corrects two words of row 622a from 13 January 2026.
    # Use the corrected text for the entire period.
    assert "Article 2 shall apply from 13 January 2026" in acts[M6]
    old = versions[STATES.index("2026-03-16")]["C", "622a"]
    versions[STATES.index("2026-03-16")]["C", "622a"] = (*old[:2], tuple(t.replace("such as tall trees", "such as tall branches") for t in old[2]))
    records, live = [], {}
    for date, now in zip(STATES, versions):
        for key in [k for k in live if k not in now or now[k] != live[k]["entry"]]:
            record = live.pop(key)
            if date in REMOVED_LATER:
                record["until"], record["endedBy"] = REMOVED_LATER[date].pop(key[1])
            else:
                record["until"], record["endedBy"] = date, REMOVED_BY[date]
        for key, entry in now.items():
            if key in live: continue
            if date == STATES[0]: start, act = date, BASE
            elif date in ADDED_LATER: act = ADDED_LATER[date]; start = ACTS[act]
            else:
                act = next(a for a, d in ACTS.items() if d == date); start = date
            if act != BASE: assert entry[0] in acts[act], (key, entry[0], act)
            live[key] = {"entry": entry, "type": key[0], "row": key[1], "from": start, "addedBy": act}
            records.append(live[key])
    assert not any(REMOVED_LATER.values()), REMOVED_LATER
    for record in live.values():
        record["until"], record["endedBy"] = REPEAL
    # A row can be renumbered without a break in publication. Keep one record per
    # unbroken period with the same reference, amendments and restriction.
    for r in records:
        r["reference"], r["publishedWith"], r["restrictions"] = r.pop("entry")
    out = []
    for r in sorted(records, key=lambda r: r["from"]):
        same = next((o for o in out if o["until"] == r["from"] and all(o[k] == r[k] for k in ("reference", "publishedWith", "restrictions"))), None)
        if same:
            if same["type"] != r["type"]:
                same["typeCorrected"] = {"from": r["from"], "previously": same["type"], "previousRow": same["row"], "by": r["addedBy"]}
            same.update({k: r[k] for k in ("type", "row", "until", "endedBy")})
        else:
            out.append(r)
    # Deletions scheduled for later than the repeal of the entire list.
    for r in out:
        if r["reference"] == "EN ISO 13849-1:2015":
            assert "Point (1)(a) of Annex I shall apply from 15 May 2027" in acts["32024D1329"]
            r["supersededDeletion"] = {"date": "2027-05-15", "by": "32024D1329"}
    assert "Implementing Decision (EU) 2023/1586 is repealed with effect from 20 January 2027" in acts["32026D2015"]
    # The list of restricted rows in Article 1 is an independent check.
    enacting = clean(fetch("02023D1586-20260907"))
    named = re.search(r"Part Three, point 2, rows ([^,]+(?:, [^,]+)*?) and (\S+), of Annex I", enacting)
    expected = set(re.split(r", ", named[1])) | {named[2]}
    actual = {k[1] for k, e in versions[-1].items() if e[2]}
    assert expected - actual == {"495"} and actual <= expected, (expected ^ actual)  # Row 495 ended on 15 May 2026.
    order = {"A": 0, "B": 1, "C": 2}
    number = lambda r: (int(re.match(r"\d+", r["row"])[0]), r["row"]) if r["row"][0].isdigit() else (0, r["row"])
    out.sort(key=lambda r: (order[r["type"]], number(r), r["from"]))
    keys = ["type", "row", "reference", "publishedWith", "restrictions", "from", "addedBy", "until", "endedBy", "typeCorrected", "supersededDeletion"]
    lines = []
    for r in out:
        item = {k: list(r[k]) if isinstance(r[k], tuple) else r[k] for k in keys if k in r and (r[k] or k in ("type", "row"))}
        lines.append("  " + json.dumps(item, ensure_ascii=False, separators=(",", ":")) + ",")
    target = ROOT / "src/lib/verification/machinery-standards-data.js"
    target.write_text("// Generated by scripts/machinery/import.py from the Publications Office. Do not edit.\n"
        "export const data = [\n" + "\n".join(lines) + "\n];\n", encoding="utf8")
    print(len(out), "periods,", len({r["reference"] for r in out}), "references,", len(versions[-1]), "rows on 2026-09-07,", len(actual), "restricted")


main()
