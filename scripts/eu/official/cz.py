"""Refresh public ČIA decision references. Requires requests and beautifulsoup4."""
import json
from html import unescape
from pathlib import Path
import re
import sys
from datetime import datetime, timezone
from time import monotonic, sleep
from urllib.parse import parse_qs, quote, urlsplit
from urllib.robotparser import RobotFileParser

import requests
from bs4 import BeautifulSoup

DIRECTORY = "https://www.cai.cz/en/?page_id=4499"
TARGET = Path(__file__).resolve().parents[3] / "data/eu/official/cz.json"

# The published Czech grant notices are mandatory under Act 22/1997 §16(5).
# https://e-sbirka.gov.cz/sb/1997/22
# Act 121/2000 §§3(a),94 covers official works, including database rights.
# https://www.mk.gov.cz/doc/cms_library/autorsky-zakon_uz_po-novele-429_2022-16782.pdf
# ČIA's designation and disclosure statement: https://www.cai.cz/?page_id=1762
# The directory import only uses identity, grant number and register links.
# The separate method examples must match the individually checked certificates.
REVIEWED = {
    "1411.3": {
        "certificate": "114/2026",
        "name": "ŠKODA JS a.s.",
        "city": "Plzeň",
        "link": "https://www.cai.cz/OA/pdf/114_2026_CS.pdf#page=2",
        "evidence": "https://www.cai.cz/?subjekt=1411-3-skoda-js-a-s",
        "rows": [
            "ČSN EN ISO 6892-1 · Metals · tensile test · 114/2026, item 1",
            "ČSN EN ISO 6892-2 · Metals · tensile test · 114/2026, item 1"
        ]
    },
    "1792": {
        "certificate": "217/2026",
        "name": "SVUM Testing s.r.o.",
        "city": "Čelákovice",
        "link": "https://www.cai.cz/OA/pdf/217_2026_CS.pdf#page=2",
        "evidence": "https://www.cai.cz/?subjekt=1792-svum-testing-s-r-o",
        "rows": [
            "ČSN EN ISO 6892-1 · Metals · static tensile test · 217/2026",
            "ČSN EN ISO 6892-2 · Metals · static tensile test · 217/2026"
        ]
    },
    "1123": {
        "certificate": "304/2024",
        "name": "TEDIKO, s.r.o.",
        "city": "Chomutov",
        "link": "https://www.cai.cz/OA/pdf/P304_2024_CS.pdf#page=1",
        "evidence": "https://www.cai.cz/?subjekt=1123-tediko-s-r-o",
        "rows": [
            "ČSN EN ISO 6892-1 · Metals · room-temperature tensile test · clause 10.3.2 excluded · 304/2024, item 1",
            "ČSN EN ISO 4136 · Transverse tensile test on welded metal joints · 304/2024, item 2"
        ]
    }
}

# Exclude names where the displayed title identifies an individual only.
WITHHOLD_NAME = {"1065", "1231", "1475", "1478", "1555", "1576", "1622",
                 "2263", "2290", "2368", "2401", "8177"}


def identity(reg, title, certificate):
    # WordPress substitutes typographical punctuation in the visible headings.
    label = unescape(title).translate(str.maketrans({
        "–": "-", "—": "-", "‑": "-", "“": '"', "”": '"', "„": '"', "’": "'",
    }))
    return reg, " ".join(label.split()), certificate


def profile_links(doc):
    # Certificate details are POST buttons. The map on the same results page
    # publishes the official deep links, including records without coordinates.
    # Decode the two public JSON arrays only. Never evaluate publisher scripts.
    result = {}
    for script in doc.find_all("script", src=False):
        body = script.string or ""
        for match in re.finditer(r"window\.caiMap(?:Missing)?Points\s*=\s*(?=\[)", body):
            entries, _ = json.JSONDecoder().raw_decode(body, match.end())
            for entry in entries:
                reg = str(entry.get("subject_number", ""))
                if reg in WITHHOLD_NAME:
                    continue
                url = entry.get("url", "")
                if not re.fullmatch(r"https://www\.cai\.cz/en/\?subjekt=[a-z0-9-]+", url):
                    raise ValueError("Check ČIA map profile URL " + reg)
                key = identity(reg, entry["title"], entry["certificate_number"])
                # The same grant can have multiple official map links, e.g.
                # separate facilities for 4080. Keep each distinct destination.
                result.setdefault(key, set()).add(url)
    return result


def parse(page):
    doc = BeautifulSoup(page, "html.parser")
    profiles = profile_links(doc)
    total = int(doc.select_one(".row-count .content").get_text(strip=True))
    items = []
    for item in doc.select(".views-row .subject-title-link"):
        label = " ".join(item.get_text(" ", strip=True).split())
        reg, sep, title = label.partition(" – ")
        if not (sep and title and re.fullmatch(r"\d{3,5}(?:\.\d+)?", reg)):
            raise ValueError("Check ČIA facility format")
        certificate = item.find_parent(class_="views-row").select_one(".osvedceni .content")
        number = certificate.get_text(strip=True) if certificate else ""
        items.append((reg, title, number, profiles.get(identity(reg, title, number), set())))
    if not items:
        raise ValueError("Missing ČIA directory page")
    links = [a["href"] for a in doc.select('a[href*="paged="]') if "per_page=50" in a["href"]]
    return total, items, links


def listing():
    # Use the site's public 50-result pages, one at a time, honouring robots.txt.
    with requests.Session() as session:
        session.headers.update({"User-Agent": "TechCodex/1.0 (+https://techcodex.org/)"})
        robots = RobotFileParser()
        rules = session.get("https://www.cai.cz/robots.txt", timeout=30)
        rules.raise_for_status()
        robots.parse(rules.text.splitlines())
        delay = max(5, robots.crawl_delay("TechCodex") or 0) + 0.25
        url = DIRECTORY + "&per_page=50&paged=1"
        expected = None
        found = []
        number = 1
        previous = monotonic()
        while url:
            if not url.startswith(DIRECTORY + "&") or not robots.can_fetch("TechCodex", url):
                raise ValueError("Check ČIA publication rules")
            sleep(max(0, previous + delay - monotonic()))
            previous = monotonic()
            page = session.get(url, timeout=40)
            page.raise_for_status()
            total, records, links = parse(page.content)
            if expected is None:
                expected = total
            if total != expected:
                raise ValueError("ČIA total changed during import")
            found.extend(records)
            number += 1
            url = next((link for link in links if parse_qs(urlsplit(link).query).get("paged") == [str(number)]), None)
        if len(found) != expected:
            raise ValueError("Incomplete ČIA directory")
        return found


def snapshot(items):
    records = []
    seen = {}
    stamp = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    profiles = {}
    for reg, title, certificate, urls in items:
        if not title or not certificate or re.search(r"@|https?://|www\.", title, re.I):
            raise ValueError("Check ČIA registration " + reg)
        # Some facilities hold multiple certificates. The number lookup
        # exposes all of them. A repeated number must have the same owner.
        if urls and reg not in WITHHOLD_NAME:
            profiles.setdefault(reg, set()).update(urls)
        if reg in seen:
            if title != seen[reg] or reg in REVIEWED:
                raise ValueError("Check multiple ČIA listings for " + reg)
            continue
        seen[reg] = title
        name = "ČIA facility " + reg if reg in WITHHOLD_NAME else title
        row = dict(reg=reg, name=name, city="", link=DIRECTORY + "&cislo=" + quote(reg), rows=[])
        if reg in REVIEWED:
            example = REVIEWED[reg]
            if title == example["name"] and certificate == example["certificate"]:
                row.update({k: example[k] for k in ("city", "link", "evidence", "rows")})
            else:
                print(f"{reg}: review new certificate before reinstating examples", file=sys.stderr)
        records.append(row)
    if not records:
        raise ValueError("No ČIA records")
    if not profiles:
        raise ValueError("No ČIA map profiles found")
    for record in records:
        urls = profiles.get(record["reg"])
        if urls:
            record["officialLinks"] = [
                dict(url=url, kind="profile", checkedAt=stamp, check="listed")
                for url in sorted(urls)
            ]
    detailed = sum(bool(r["rows"]) for r in records)
    return {
        "code": "CZ", "source": DIRECTORY,
        "terms": "https://e-sbirka.gov.cz/sb/2000/121",
        "basis": "ČIA publishes accreditation grants under Act 22/1997 §16(5). This index uses public grant facts under the official-work provisions of Act 121/2000 §§3(a) and 94. No general licence for scope annexes is assumed.",
        "checkedAt": stamp,
        "extent": "directory",
        "scope": f"{len(records):,} distinct facility numbers from all {len(items):,} default ČIA listings across categories. Direct profiles for {len(profiles):,} numbers matched by number, certificate and holder on the published map. Personal-name-only entries use a facility label. Selected mechanical tests for {detailed} facilities. Check current status and replacement certificates.",
        "records": records,
    }


def save(data):
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(data["scope"])


if __name__ == "__main__":
    save(snapshot(listing()))
