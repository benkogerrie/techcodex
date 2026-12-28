"""Cross-check an EU snapshot against two Swiss public-authority publications.

This comparison makes no request to the ECHA database. An unchanged result
describes agreement with the reviewed Swiss documents only. The workbook
does not specify EU inclusion dates, and the explanatory note is not an EU
registry. A new edition or changed annotation requires a separate review.
"""
from collections import Counter
from datetime import datetime
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess
import unicodedata
from urllib.parse import urljoin
from zipfile import ZipFile

from bs4 import BeautifulSoup
from lxml import etree

PINS = Path(__file__).with_name("swiss-svhc-pins.json")
SNAPSHOT = Path(__file__).resolve().parents[2] / "src/data/reach/generated/svhc.json"
WORKBOOK_PAGE = "https://www.anmeldestelle.admin.ch/de/liste-der-besonders-besorgniserregenden-stoffe-svhc"
REPORT_PAGE = "https://www.anmeldestelle.admin.ch/de/anpassung-der-anhaenge-2-und-3-der-chemikalienverordnung"
WORKBOOK_URL = ("https://www.fedlex.admin.ch/filestore/fedlex.data.admin.ch/eli/oce/2025/101/"
                "de/xlsx/fedlex-data-admin-ch-eli-oce-2025-101-de-xlsx.xlsx")
REPORT_URL = ("https://www.anmeldestelle.admin.ch/dam/de/sd-web/7A5uWyeM7l3m/"
              "Erl%C3%A4uterungen_%C3%84nderung_Anhang_3_ChemV_IKT1.2.27_July2026.pdf")
LIMIT = 4 * 1024 * 1024
SHEET = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
MEMBER_ID = "name-4-nonylphenol-branched-and-linear-ethoxylated-substances-with-a-linear-and-or-br"
REPORT_GROUP = "0b0236e18c37f486"
# Only this precise case change is accepted in the historical workbook.
CASE_PAIR = ("cas-81-15-2", "5-tert-butyl-2,4,6-trinitro-m-xylene (musk xylene)",
             "5-tert-butyl-2,4,6-trinitro-m-xylene (Musk xylene)")
REPORT_QUALIFIER = "substancehavingacomplexcompositionwith<80%oftheaboveconstituentsandotherreactionsideproducts"


class Difference(Exception):
    """Fixed diagnostic only. Do not copy document text into public logs."""


def require(condition, note):
    if not condition:
        raise Difference(note)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def clean(text):
    return " ".join(unicodedata.normalize("NFC", text).split())


def compact(text):
    return clean(text).replace(" ", "")


def cell_pair(ec, cas):
    return tuple(None if n == "-" else n for n in (ec, cas))


def pair(record):
    return record["ecNumber"], record["casNumber"]


def xml(raw):
    return etree.fromstring(raw, parser=etree.XMLParser(load_dtd=False, resolve_entities=False, no_network=True))


def worksheet(raw):
    """Only parse shared text and the seven columns of the reviewed Fedlex XLSX."""
    with ZipFile(BytesIO(raw)) as archive:
        def read(name):
            if archive.namelist().count(name) != 1:
                raise ValueError("ambiguous sheet")
            with archive.open(name) as stream:
                data = stream.read(LIMIT + 1)
            if len(data) > LIMIT:
                raise ValueError("oversized sheet")
            return xml(data)
        strings = ["".join(t.text or "" for t in s.iter(SHEET + "t"))
                   for s in read("xl/sharedStrings.xml").findall(SHEET + "si")]
        sheet = read("xl/worksheets/sheet1.xml")
    rows = {}
    for number, row in enumerate(sheet.iter(SHEET + "row"), 1):
        if row.get("r") != str(number):
            raise ValueError("row order")
        if number <= 6:
            continue
        cells = row.findall(SHEET + "c")
        if len(cells) != 7:
            raise ValueError("column count")
        values = []
        for letter, cell in zip("ABCDEFG", cells):
            value = cell.findtext(SHEET + "v")
            if cell.get("r") != letter + str(number) or cell.get("t") != "s" or not value.isdigit():
                raise ValueError("unexpected cell")
            values.append(clean(strings[int(value)]))
        rows[number] = values
    if len(rows) != 492 or len({r[5] for r in rows.values()}) != 247:
        raise ValueError("incomplete Swiss list")
    return rows


def reason(label):
    """Keep distinct human-health and environmental grounds under Article 57(f)."""
    match = re.search(r"\(Article (57[a-e]|57\(f\) - (environment|human health))\)$", label)
    if not match:
        raise ValueError("unrecognised reason")
    if match[2]:
        return {"label": label, "article": "57f-" + match[2].replace(" ", "-"), "scope": match[2]}
    return {"label": label, "article": match[1]}


def reasons(record):
    labels = [r["label"] for r in record["reasons"]]
    require(len(labels) == len(set(labels)) and labels and record["reasons"] == [reason(t) for t in labels],
            "reason code or scope")
    return set(labels)


def historical(record, pin, sheet):
    key, row = record["id"], pin["row"]
    numbers = range(row, row + pin["memberRows"] + 1)
    group = [sheet[n] for n in numbers]
    name, qualifier, ec, cas, labels, links, _ = group[0]
    require(all(v[4:6] == [labels, links] for v in group), "group decision or reasons")
    expected = name + (" " + qualifier if pin.get("includeQualifier") else "")
    title = clean(record["name"])
    require(title == expected or (key, title, expected) == CASE_PAIR, "name")
    require(pair(record) == cell_pair(ec, cas), "EC or CAS")
    # Keep only verified differences as separately attributed Swiss information.
    eu_reasons = reasons(record)
    swiss = set(labels.split("#"))
    extra = [reason(t) for t in sorted(swiss - eu_reasons)]
    require(eu_reasons <= swiss and extra == pin.get("additionalReasons", []), "inclusion reasons")
    link = record["decisionUrl"]
    comparison = "absent" if link is None else "same" if link in links.split("#") else "different"
    require(comparison == pin["decisionLink"] and bool(pin.get("decisionLinkDifference")) == (comparison == "different"),
            "decision link")
    if comparison == "different":
        require(digest(link.encode()) == pin["historicalLinkSha256"] and record["decision"] == "ED/67/2008",
                "archival decision reference")
    members = Counter(pair(m) for m in record["members"])
    source = Counter(cell_pair(r[2], r[3]) for r in group[1:])
    if key == MEMBER_ID:
        # Row 284 does not print the CAS number carried in one local member.
        require(pin.get("memberIdentifierDifference") and row == 281 and sheet[284][2:4] == ["-", "-"],
                "member exception")
        require(members - source == Counter({(None, "68412-54-4"): 1}) and
                source - members == Counter({(None, None): 1}), "member identifier difference")
    else:
        require(members == source and not pin.get("memberIdentifierDifference"), "member identifiers")
    return numbers


def positions(raw):
    out = subprocess.run(["pdftotext", "-bbox", "-", "-"], input=raw,
                         capture_output=True, timeout=25, check=True).stdout
    pages = xml(out).findall(".//{*}page")
    if len(pages) != 5:
        raise ValueError("unexpected Swiss report")
    return {i: sorted((round(float(w.get("yMin"))), round(float(w.get("xMin"))), w.text)
                      for w in p.findall(".//{*}word")) for i, p in enumerate(pages, 1)}


def column(words, x1, x2, y1, y2):
    return compact("".join(word for y, x, word in words if x1 <= x < x2 and y1 <= y < y2))


def report_codes(pages):
    text = " ".join(word for y, x, word in pages[1])
    matches = re.findall(r"décision (D\(\d{4}\)\d+-DC) du (\d{2}/\d{2}/\d{4})[ ,;]+"
                         r"date de l.inclusion : (\d{2}/\d{2}/\d{4})", text)
    if len(matches) != 3 or len(set(m[0] for m in matches)) != 3:
        raise ValueError("ambiguous inclusion dates")

    def iso(t):
        return datetime.strptime(t, "%d/%m/%Y").date().isoformat()
    return {number: (iso(decided), iso(included)) for number, decided, included in matches}


# Reviewed row locations in the two different tables. All coordinates in points.
REPORT_ROWS = {
    1: (2, 237, 331, 3, 402), 2: (2, 331, 435, 3, 496), 3: (2, 435, 539, 4, 401),
    4: (2, 539, 736, 4, 474), 5: (2, 736, 790, 4, 671), 6: (3, 162, 240, 5, 172),
}


def pdf_pair(words, y):
    ec = column(words, 221, 280, y - 2, y + 3)
    cas = column(words, 280, 330, y - 2, y + 3)
    if not ec or not cas:
        raise ValueError("missing EC/CAS cells")
    return cell_pair(ec, cas)


def recent(record, pin, pages, decisions):
    entry = pin["reportEntry"]
    p, top, bottom, q, y = REPORT_ROWS[entry]
    require(pin["reportPage"] == p and pin["identifierPage"] == q, "report page binding")
    require(column(pages[p], 74, 84, top - 2, top + 3) == str(entry)
            and column(pages[q], 74, 84, y - 2, y + 3) == str(entry), "report row numbers")
    name = column(pages[p], 100, 217, top - 1, bottom - 1)
    if entry == 4 and record["id"] == "0b0236e18b5024d9":
        require(name.endswith(REPORT_QUALIFIER), "description of report entry 4")
        name = name[:-len(REPORT_QUALIFIER)]
    require(compact(record["name"]) == name, "name")
    require(pair(record) == pdf_pair(pages[q], y), "EC or CAS")
    require({compact(t) for t in reasons(record)} == {column(pages[p], 217, 358, top - 1, bottom - 1)},
            "reason for inclusion")
    # Page 1 gives the three decision/date pairs collectively. Per-entry
    # attribution follows the reviewed ID mapping, not an itemised decision table.
    decision = pin["decision"]
    require(record["decision"] == decision and decisions[decision] == (pin["decided"], record["inclusionDate"]),
            "decision or inclusion date")
    if entry == 2:
        require(record["id"] == REPORT_GROUP and pin.get("memberIdentifierDifference"), "report group")
        printed = Counter(pdf_pair(pages[page], height) for page, heights in
                          [(3, (527, 580, 622, 674, 726, 758)), (4, (152, 245, 339))]
                          for height in heights)
        local = Counter(pair(m) for m in record["members"])
        require(column(pages[3], 221, 280, 682, 687) == "685-154-2"
                and printed - local == Counter({("947-368-7", None): 1})
                and local - printed == Counter({(None, None): 1}), "report member identifiers")
    else:
        require(not record["members"], "additional members")


def result(status, note, **data):
    return {"result": status, "note": note, **data}


def audit(snapshot, workbook_bytes, report_bytes, pins):
    for name, raw, magic in (("workbook", workbook_bytes, b"PK"), ("report", report_bytes, b"%PDF-")):
        if not raw.startswith(magic):
            raise ValueError("unexpected document type")
        require(digest(raw) == pins[name]["sha256"], "new Swiss " + name + " requires review")
    sheet = worksheet(workbook_bytes)
    pages = positions(report_bytes)
    decisions = report_codes(pages)
    bindings = pins["entries"]
    records = {record["id"]: record for record in snapshot}
    require(len(snapshot) == len(records) == 253 and set(records) == set(bindings), "snapshot identifiers")
    used_rows, used_entries, used_codes = [], [], set()
    additional = link_matches = link_differences = conflicts = 0
    for key, pin in bindings.items():
        record = records[key]
        try:
            if "row" in pin:
                used_rows.extend(historical(record, pin, sheet))
                link_matches += int(pin["decisionLink"] == "same")
                link_differences += int(pin["decisionLink"] == "different")
                additional += len(pin.get("additionalReasons", []))
                conflicts += int(bool(pin.get("additionalReasons")))
            else:
                recent(record, pin, pages, decisions)
                used_entries.append(pin["reportEntry"])
                used_codes.add(record["decision"])
        except Difference as error:
            location = "sheet row " + str(pin["row"]) if "row" in pin else "report entry " + str(pin["reportEntry"])
            raise Difference(location + " (" + str(error) + ")") from error
    require(sorted(used_rows) == sorted(sheet) and sorted(used_entries) == sorted(REPORT_ROWS)
            and used_codes == set(decisions), "duplicate or missing evidence")
    counts = dict(workbookEntries=247, reportEntries=6, identities=253, reasonsCompared=253,
                  additionalSwissReasons=additional, rowsWithAdditionalReasons=conflicts,
                  matchingDecisionLinks=link_matches, differingDecisionLinks=link_differences,
                  missingLocalDecisionLinks=247-link_matches-link_differences, decisionDatePairs=len(decisions),
                  memberIdentifierDifferences=2)
    return result("unchanged", (
        "253 Swiss identity matches (247 Fedlex entries and 6 in the Swiss explanatory report). "
        f"{additional} extra Swiss reasons across {conflicts} entries. {link_differences} decision links differ. "
        "Two groups have identifier differences. The report lists three EU decision/date pairs. "
        "Swiss evidence alone cannot establish EU list currency."
    ), counts=counts)


def compare(snapshot, workbook_bytes, report_bytes):
    """Compare two complete publications without network access or snapshot writes."""
    try:
        return audit(snapshot, workbook_bytes, report_bytes, json.loads(PINS.read_bytes()))
    except Difference as exc:
        return result("changed", "Review Swiss comparison: " + str(exc) + ".")
    except Exception as exc:
        return result("unverified", "Swiss evidence could not be validated (" + type(exc).__name__ + ").")


def catalogued(raw, page, expected, kind):
    """A superseded document reachable at its old URL cannot renew this review."""
    main = BeautifulSoup(raw, "html.parser").select_one("main")
    if not main:
        raise ValueError("Swiss page missing")
    urls = {urljoin(page, a["href"]) for a in main.select("a[href]")}
    choices = {url for url in urls if (url.endswith(".xlsx") if kind == "workbook"
               else "Anhang_3_ChemV" in url and url.endswith(".pdf"))}
    if not choices:
        raise ValueError("document link absent")
    require(choices == {expected}, "the Swiss " + kind + " publication link changed")


def check(fetch):
    """Network boundary. Never follow links read from an external document."""
    part = "comparison pins"
    try:
        pins = json.loads(PINS.read_bytes())
        payloads = []
        for kind, page, url in (("workbook", WORKBOOK_PAGE, WORKBOOK_URL), ("report", REPORT_PAGE, REPORT_URL)):
            require(pins[kind]["page"] == page and pins[kind]["url"] == url, "Swiss publication mapping")
            part = kind + " index"
            catalogued(fetch(page), page, url, kind)
            part = kind
            payloads.append(fetch(url))
        part = "snapshot"
        return compare(json.loads(SNAPSHOT.read_bytes()), *payloads)
    except Difference as exc:
        return result("changed", "Review Swiss comparison: " + str(exc) + ".")
    except Exception as exc:
        # Keep upstream HTML and untrusted exception messages out of the report.
        return result("unverified", f"Swiss {part} unavailable ({type(exc).__name__}).")
