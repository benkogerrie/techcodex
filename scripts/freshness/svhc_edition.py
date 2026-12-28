"""Cross-check Candidate List entries against official REACH publications.

INERIS maintains the edition date and entry count. The French ministry's
TECP2519265V annex covers the first 250 entries. Two Norwegian Environment
Agency bulletins cover entries 251–253. These are identity and edition
checks. They cannot replace ECHA for a legal determination.
"""
import hashlib
import json
import re
from datetime import datetime, timezone
from io import BytesIO

from bs4 import BeautifulSoup
import pdfplumber


FOCUS = "https://reach-info.ineris.fr/focus/svhc-et-articles"
CHEM = "https://chem.echa.europa.eu/obligation-lists/candidateList"
NEWS = "https://www.miljodirektoratet.no/aktuelt/fagmeldinger/2026/februar-2026/nye-stoffer-pa-kandidatlista/"
NEWS_2025 = "https://www.miljodirektoratet.no/aktuelt/fagmeldinger/2025/november-2025/nytt-stoff-pa-kandidatlista/"
ANNEX = "https://www.bulletin-officiel.developpement-durable.gouv.fr/documents/Bulletinofficiel-0034110/TECP2519265V.pdf"
ANNEX_SHA = "2801bbfcfcb924d6e361dcd064a61f66ae966caa94a78e6804a32e3328f7ea65"
SHA256 = "4179d9d207f01947565688e0ecbc5987f0689b34b8acaee49c911ff29cd87c43"

# Individually reviewed group names. The numbers are one-based annex rows
# in the pinned PDF. Some have individual member identifiers where ECHA
# lists no group number. Never reuse these associations for another edition.
GROUPS = {
    12: "0b0236e1807d8e7e",
    30: "0b0236e1807d9b69",
    39: "0b0236e1807d9db4",
    56: "name-zirconia-aluminosilicate-refractory-ceramic-fibres-are-fibres-covered-by-index-n",
    57: "name-aluminosilicate-refractory-ceramic-fibres-are-fibres-covered-by-index-number-650",
    122: "name-cyclohexane-1-2-dicarboxylic-anhydride-all-possible-combinations-of-the-cis-and-",
    123: "name-hexahydromethylphthalic-anhydride-including-cis-and-trans-stereo-isomeric-forms-",
    125: "name-4-4-oxydianiline-and-its-salts",
    136: "name-4-1-1-3-3-tetramethylbutyl-phenol-ethoxylated-covering-well-defined-substances-a",
    137: "name-4-nonylphenol-branched-and-linear-substances-with-a-linear-and-or-branched-alkyl",
    155: "name-sodium-perborate-perboric-acid-sodium-salt",
    161: "name-reaction-mass-of-2-ethylhexyl-10-ethyl-4-4-dioctyl-7-oxo-8-oxa-3-5-dithia-4-stan",
    162: "name-1-2-benzenedicarboxylic-acid-di-c6-10-alkyl-esters-or-mixed-decyl-and-hexyl-and-",
    163: "name-5-sec-butyl-2-2-4-dimethylcyclohex-3-en-1-yl-5-methyl-1-3-dioxane-1-5-sec-butyl-",
    168: "name-perfluorononan-1-oic-acid-and-its-sodium-and-ammonium-salts",
    171: "name-nonadecafluorodecanoic-acid-pfda-and-its-sodium-and-ammonium-salts",
    172: "name-4-heptylphenol-branched-and-linear-substances-with-a-linear-and-or-branched-alky",
    174: "name-perfluorohexane-1-sulphonic-acid-and-its-salts-pfhxs",
    175: "name-reaction-products-of-1-3-4-thiadiazolidine-2-5-dithione-formaldehyde-and-4-hepty",
    176: "name-1-6-7-8-9-14-15-16-17-17-18-18-dodecachloropentacyclo-12-2-1-16-9-02-13-05-10-oc",
    198: "name-2-3-3-3-tetrafluoro-2-heptafluoropropoxy-propionic-acid-its-salts-and-its-acyl-h",
    201: "name-tris-4-nonylphenyl-branched-and-linear-phosphite-tnpp-",
    202: "0b0236e183da8013",
    211: "0b0236e18544f41d",
    213: "0b0236e185f78bbb",
    214: "0b0236e185f8aba9",
    217: "0b0236e185f78852",
    218: "0b0236e185fbe311",
    219: "0b0236e185f788ad",
    222: "0b0236e186a295cf",
    226: "0b0236e187e718eb",
    229: "0b0236e187e725ba",
}

GROUP_NAMES_SHA = "bb79a6b2b9dc46cc0c4dc3284a113c46e96ab97df0c3d110173d6fd335778b30"

# Exceptions are literal comparisons limited to one publication and row.
# Hydrazine omits its second CAS. Three numbers were printed like dates.
# Rows 143 and 241 transpose CAS and EC. Do not repair unknown values.
CAS_EXCEPTIONS = {
    50: ("302-01-2", "206-114-9", "302-01-2, 7803-57-8"),
    189: ("0541-02-06", "208-764-9", "541-02-6"),
    193: ("1985-01-08", "201-581-5", "85-01-8"),
    195: ("0207-08-09", "205-916-6", "207-08-9"),
}
SWAPPED = {143: ("799-990-1", "-"), 241: ("201-279-3", "80-43-3")}
MONTHS = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()


def text(node):
    return " ".join(node.get_text(" ").split())


def french(raw):
    doc = BeautifulSoup(raw, "html.parser")
    rows = [text(p) for p in doc.select("p") if p.find("a", href=CHEM) and "(SVHC)" in text(p)]
    if len(rows) != 1:
        raise ValueError("Missing or ambiguous INERIS publication")
    items = re.findall(r'Depuis le (\d\d/\d\d/\d{2,4}), elle contient désormais (\d+) "?substances"?\s*\(entrées\)', rows[0])
    if len(items) != 1:
        raise ValueError("Missing or ambiguous INERIS edition")
    day, count = items[0]
    day = datetime.strptime(day, "%d/%m/%y" if len(day) == 8 else "%d/%m/%Y").date()
    if day > datetime.now(timezone.utc).date():
        raise ValueError("Future INERIS date")
    return day.isoformat(), int(count)


def norwegian_2025(raw):
    doc = BeautifulSoup(raw, "html.parser")
    matching = [p for p in doc.select("p") if "ble oppført på lista 5. november 2025." in text(p)]
    if len(matching) != 1:
        raise ValueError("Missing or ambiguous 2025 bulletin")
    previous = matching[0].find_previous_sibling()
    if previous is None or 'inneholder nå 251 stoffer som er identifisert som SVHC' not in text(previous):
        raise ValueError("Missing total in 2025 bulletin")
    match = re.fullmatch(r"Den bromerte flammehemmeren (.+) \(EC-nr: ([-0-9]+), CAS-nr: ([-0-9]+)\) "
                         r"ble oppført på lista 5\. november 2025\. .*\(vPvB\)\.", text(matching[0]))
    if not match:
        raise ValueError("Missing identifiers in 2025 bulletin")
    return [match.groups() + ("57e",)]


def norwegian(raw):
    doc = BeautifulSoup(raw, "html.parser")
    headings = [h for h in doc.select("h2") if text(h) == "Disse stoffene ble oppført på lista den 4. februar 2026:"]
    if len(headings) != 1:
        raise ValueError("Wrong official bulletin")
    previous, following = headings[0].find_previous_sibling(), headings[0].find_next_sibling()
    if previous is None or 'inneholder nå 253 stoffer som er identifisert som SVHC' not in text(previous):
        raise ValueError("Missing total in the Norwegian bulletin")
    if following is None or following.name != "ul":
        raise ValueError("Missing Norwegian additions")
    rows = []
    for line in following.find_all("li", recursive=False):
        entry = re.fullmatch(r"(.+) \(EC-nr: ([-0-9]+); CAS-nr: ([-0-9]+)\)", text(line))
        if not entry:
            raise ValueError("Unrecognised Norwegian entry")
        rows.append(entry.groups())
    if not rows:
        raise ValueError("No additions in Norwegian bulletin")
    reasons = following.find_next_sibling()
    if (len(rows) != 2 or reasons is None or "organskade ved gjentatt eksponering" not in text(reasons)
            or "skadelig for reproduksjonen" not in text(reasons)):
        raise ValueError("Missing ordered reasons in 2026 bulletin")
    return sorted([rows[0] + ("57f-human-health",), rows[1] + ("57c",)])


def french_date(value):
    first = re.match(r"(\d+) (\S+) (\d{4})\b", " ".join(value.split()))
    if not first:
        raise ValueError("Unrecognised date")
    return datetime(int(first[3]), MONTHS.index(first[2]) + 1, int(first[1])).date().isoformat()


def identity(row, cas, ec):
    if row in SWAPPED:
        if (cas, ec) != SWAPPED[row]:
            raise ValueError("Unknown ID column difference")
        cas, ec = ec, cas
    if row in CAS_EXCEPTIONS:
        if (cas, ec) != CAS_EXCEPTIONS[row][:2]:
            raise ValueError("Unknown CAS difference")
        cas = CAS_EXCEPTIONS[row][2]
    return (tuple(sorted(cas.replace(",", " ").split())), ec)


def reconcile(rows, history):
    if len(rows) != 250 or len(history) != 250:
        raise ValueError("Incomplete June 2025 edition")
    names = "\n".join(" ".join(rows[i - 1][0].split()) + "=" + key for i, key in GROUPS.items())
    if hashlib.sha256(names.encode()).hexdigest() != GROUP_NAMES_SHA:
        raise ValueError("Group name mapping requires review")
    numbered = {}
    groups = {}
    for item in history:
        if not item["ecNumber"] and not item["casNumber"]:
            groups[item["id"]] = item
        else:
            numbered[identity(None, item["casNumber"] or "-", item["ecNumber"] or "-")] = item
    if len(numbered) != 218 or set(groups) != set(GROUPS.values()):
        raise ValueError("Unexpected group or identifier count")
    for row, (name, cas, ec, date) in enumerate(rows, 1):
        if not name or not name.strip():
            raise ValueError("Missing identity")
        # A match consumes one unique local identity, even for group entries.
        if row in GROUPS:
            item = groups.pop(GROUPS[row], None)
        else:
            item = numbered.pop(identity(row, cas, ec), None)
        if not item:
            raise ValueError("Unexpected or duplicate entry")
        day = french_date(date)
        # ECHA's announcement and decision ED/21/2016 give 20 June.
        # The French bulletin incorrectly prints 15 June on page 11.
        if row == 169 and (cas, ec, day) == ("50-32-8", "200-028-5", "2016-06-15"):
            day = "2016-06-20"
        if day != item["inclusionDate"]:
            raise ValueError("Inclusion date requires review")
    if numbered or groups:
        raise ValueError("Unmatched entries")


def check_annex(raw, history):
    if not raw.startswith(b"%PDF-"):
        raise ValueError("Missing French PDF")
    if hashlib.sha256(raw).hexdigest() != ANNEX_SHA:
        return False
    # Only open this previously inspected publication. No network lookups.
    with pdfplumber.open(BytesIO(raw)) as pdf:
        if len(pdf.pages) != 15 or "TECP2519265V" not in pdf.pages[0].extract_text():
            raise ValueError("Wrong official bulletin")
        rows = []
        for page in pdf.pages[3:]:
            tables = page.extract_tables()
            if len(tables) != 1:
                raise ValueError("Missing or ambiguous table")
            rows.extend(tables[0])
    if not rows or rows[0][1:3] != ["Numéro CAS", "Numéro CE"]:
        raise ValueError("Unexpected column order")
    reconcile(rows[1:], history)
    return True


def edition(snapshot_bytes, fetch):
    """Call with an HTTPS fetcher returning bytes. Unknown formats must fail closed."""
    if hashlib.sha256(snapshot_bytes).hexdigest() != SHA256:
        raise ValueError("Local ECHA snapshot requires review")
    snapshot = json.loads(snapshot_bytes)
    day, count = french(fetch(FOCUS))
    if (day, count) != (max(s["inclusionDate"] for s in snapshot), len(snapshot)):
        return "changed", f"INERIS reports {count} entries dated {day}. Review with ECHA."
    if count != 253 or day != "2026-02-04" or len({s["id"] for s in snapshot}) != 253:
        raise ValueError("Unexpected scope")
    history = [s for s in snapshot if s["inclusionDate"] <= "2025-06-25"]
    if not check_annex(fetch(ANNEX), history):
        return "changed", "The ministry PDF for the first 250 Candidate List entries needs review."
    for date, url, parse in [("2025-11-05", NEWS_2025, norwegian_2025), ("2026-02-04", NEWS, norwegian)]:
        expected = sorted((s["name"], s["ecNumber"] or "-", s["casNumber"] or "-", s["reasons"][0]["article"])
                          for s in snapshot if s["inclusionDate"] == date and len(s["reasons"]) == 1)
        if parse(fetch(url)) != expected:
            return "changed", f"Norway's official bulletin differs from the {date} additions."
    return "edition_match", (
        f"French and Norwegian REACH publications corroborate all {count} identities for the {day} edition. "
        "ECHA's 20 June 2016 date for benzo[a]pyrene takes precedence over France's 15 June. "
        "Six historical identifier differences were reviewed. The full ECHA table, including all "
        "reasons and decision references, was not independently rechecked.")
