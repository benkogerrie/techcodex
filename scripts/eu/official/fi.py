"""Refresh FINAS T-series decision metadata with the official wildcard form.

Run python3 scripts/eu/official/fi.py with beautifulsoup4 installed. Fetch only
public listing pages and the four hand-reviewed annexes, never the entire corpus.
The directory covers three-digit T identifiers only. No site is inferred from
an organisation's name, address or an unreviewed decision.

FINAS identifies the accreditation scope as a public decision annex.
https://www.finas.fi/sites/en/accreditation/Pages/default.aspx
https://www.finlex.fi/fi/lainsaadanto/2005/920 (§7)
https://www.finlex.fi/fi/lainsaadanto/1961/404 (§9(1)(4), §9(2), §49(3))
https://eur-lex.europa.eu/eli/dir/2019/1024/oj/eng (arts. 1, 3)
https://www.finlex.fi/fi/hallituksen-esitykset/2021/74 (pp. 15–16)
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import re
from time import sleep
from urllib.error import HTTPError, URLError
from urllib.parse import quote, unquote
from urllib.request import urlopen

from bs4 import BeautifulSoup


SOURCE = "https://www.finas.fi/sites/en/operators/Pages/default.aspx"
PDF_ROOT = "https://www.finas.fi/Scopes/"
OUTPUT = Path(__file__).resolve().parents[3] / "data/eu/official/fi.json"
# City and selected search terms belong to these reviewed decisions only.
REVIEWED = {
    "T002": ("a1003d99446bdb4cb533e937e133e4e159578b7dd086a7347f73084d9277f8ea", "Raahe", [
        "SFS-EN ISO 6892-1:2019 · Tensile test on metals",
        "SFS-EN ISO 6892-2:2018 · Tensile test on metals at elevated temperature",
        "SFS-EN ISO 6506-1:2014 · Brinell hardness of metals",
        "SFS-EN ISO 6507-1:2023 · Vickers hardness of metals",
    ]),
    "T027": ("a547c4efe76e5ebd1d7a7bbc1bb731497e5cfc294ef896890a8c29a2bc660711", "Tampere", [
        "SFS-EN ISO 6892-1:2019 · Tensile test on metals",
        "SFS-EN ISO 6892-2:2026 · Tensile test on metals at elevated temperature",
        "SFS-EN ISO 6508-1:2024 · Rockwell hardness of metals",
    ]),
    "T057": ("f020a2ede7bf44b68edd7a45f940861feda11c74212c6c1a26de90d979539034", "Hämeenlinna", [
        "SFS-EN ISO 6892-1:2019 · Tensile test on metals",
        "SFS-EN 13523-2:2021 · Gloss of organically coated flat steel",
        "SFS-EN ISO 2808:2019 · Film thickness on organically coated flat steel",
    ]),
    "T259": ("debe366ff74733daab7c03c6fd8bf288e097a534c973143c27b542d6210ef09a", "Espoo", [
        "SFS-EN ISO 6892-1:2019 · Tensile test on metals at TE21",
        "SFS-EN ISO 6892-2:2018 · Tensile test on metals at TE21",
        "SFS-EN ISO 6507-1:2023 · Vickers hardness of metals at TE21",
    ]),
}


def fetch(url):
    for attempt in range(3):
        try:
            with urlopen(url, timeout=35) as response:
                if not response.url.startswith("https://www.finas.fi/"):
                    raise ValueError("Check FINAS redirect")
                return response.read()
        except (URLError, TimeoutError) as error:
            if attempt == 2 or isinstance(error, HTTPError) and error.code < 500:
                raise
            sleep(2 ** attempt)


def search(prefix):
    # FINAS documents * for partial matches. The free-text search also matches
    # references to other registrations, so always compare the ID column.
    page = BeautifulSoup(fetch(f"{SOURCE}?k={prefix}*"), "html.parser")
    if "Accredited operators" not in page.get_text(" ", strip=True):
        raise ValueError(f"Unexpected FINAS search page at {prefix}")
    links = page.select('a[href*="/Scopes/"]')
    found = {}
    for link in links:
        fields = [cell.get_text(" ", strip=True) for cell in link.find_parent("tr").find_all("td")]
        if len(fields) != 6 or not fields[3]:
            raise ValueError(f"Check FINAS table layout at {prefix}")
        name, reg = fields[2:4]
        if not reg.startswith(prefix):
            continue
        if not re.fullmatch(r"T[0-9]{3}", reg):
            raise ValueError(f"Review FINAS registration format {reg}")
        href = unquote(link["href"])
        if (not href.startswith(PDF_ROOT + reg) or not href.lower().endswith(".pdf")
                or href != unquote(fields[1]) or not name or "@" in name):
            raise ValueError(f"Review FINAS listing for {reg}")
        pdf = quote(href, safe=":/")
        found.setdefault(reg, set()).add((name, pdf))
    return len(links), found


def primary(reg, choices):
    if len(choices) == 1:
        return next(iter(choices))
    # Some decisions (e.g. T070) have several separately published annexes.
    # Use the publisher's cover sheet once, never an arbitrary department.
    covers = [(name, url) for name, url in choices if "etusivu" in url.lower()]
    if len(covers) == 1 and all(name.startswith(covers[0][0]) for name, _ in choices):
        return covers[0]
    raise ValueError(f"Review multiple FINAS documents for {reg}")


def directory():
    # The result page displays 15 entries. Split full pages into disjoint
    # numeric prefixes until every page fits, including unrelated mentions.
    pending = [f"T{i}" for i in range(10)]
    records = {}
    with ThreadPoolExecutor(max_workers=3) as pool:
        while pending:
            next_level = []
            for prefix, (count, found) in zip(pending, pool.map(search, pending)):
                if count >= 15:
                    if len(prefix) == 4:
                        raise ValueError(f"Cannot resolve truncated FINAS query {prefix}")
                    next_level.extend(prefix + str(n) for n in range(10))
                    continue
                for reg, choices in found.items():
                    records[reg] = primary(reg, choices)
            pending = next_level
    return records


def collect():
    entries = directory()
    if not REVIEWED.keys() <= entries.keys():
        raise ValueError("Check missing FINAS decision or change in directory format")
    records = []
    for reg, (name, pdf) in sorted(entries.items()):
        city, rows = "", []
        if reg in REVIEWED:
            expected, place, labels = REVIEWED[reg]
            if sha256(fetch(pdf)).hexdigest() == expected:
                city, rows = place, labels
            else:
                print(f"{reg}: edition changed, omitting site and method labels pending review")
        records.append(dict(reg=reg, name=name, city=city, link=pdf,
                            evidence=f"{SOURCE}?k={reg}", rows=rows))
    reviewed = [r["reg"] for r in records if r["rows"]]
    return {
        "code": "FI",
        "source": SOURCE,
        "terms": "https://www.finlex.fi/fi/lainsaadanto/1961/404",
        "basis": (
            "FINAS, Finnish Safety and Chemicals Agency (Tukes). Factual identifiers, "
            "organisation names and links to public decisions under Act 920/2005 §7. "
            "Finnish Copyright Act §§9 and 49 and Directive (EU) 2019/1024, arts. 1(6) "
            "and 3, support reuse of public decision facts. Independent works and "
            "third-party rights remain outside this index."
        ),
        "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "extent": "directory",
        "scope": (
            "Published decisions found under T000–T999 in the FINAS English operator search, "
            "including medical laboratories. "
            "One entry per registration. "
            + ("Selected sites and methods only for " + ", ".join(reviewed) + ". "
               if reviewed else "No sites or methods reviewed for these editions. ")
            + ("T259 refers to VTT FutureHub (TE21). " if "T259" in reviewed else "")
            + "Check the latest annex for scope, sites and status."
        ),
        "records": records,
    }


if __name__ == "__main__":
    data = collect()
    OUTPUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"FINAS: {len(data['records'])} registrations")
