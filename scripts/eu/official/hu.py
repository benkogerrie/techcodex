"""Refresh public NAH organisation links (requests, beautifulsoup4). No bulk annex downloads.

Run python3 scripts/eu/official/hu.py. Public counts include individuals.
Only organisations in complete, direct category lists are eligible.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import sys
import time
import unicodedata
from zoneinfo import ZoneInfo

from bs4 import BeautifulSoup
import requests

BASE = "https://nah.gov.hu/"
ROOT = "hu/kategoriak/"
TESTING = ROOT + "vizsgalolaboratorium--testing/"
# Management systems is a tree of overlapping subcategories. The direct list for
# proficiency testing providers returned 6 records against a published 7.
EXCLUDED = {
    ROOT + "iranyitasi-rendszertanusitas--management-systems-c/",
    ROOT + "jartassagi-vizsgalat--proficiency-testing-provider/",
}
TARGET = Path(__file__).resolve().parents[3] / "data/eu/official/hu.json"

# Preserve the separately reviewed evidence only for the checked document edition.
REVIEWED = {'NAH-1-1918/2023': {'sha256': 'c65e35bfd0dabb0458444134ebc5dfd6f2a7b52a231c9a4277a28809a6dbbf76',
                     'link': 'https://nah.gov.hu/admin/staticmedia/Reszletezo_okiratok/RO3-250312-1-1918-2023-B2-BNN-26652573_a.pdf#page=2',
                     'city': 'Paks',
                     'rows': ['MSZ EN ISO 6892-1:2020 · Metals · room-temperature tensile test · 0–600 kN · annex 3, '
                              '2026-03-12']},
 'NAH-1-1529/2024': {'sha256': 'f9aeb5bbedf9c3ecd80a0064dc11df4a0cdf80c6ea35fc3b39cebeb690cd5107',
                     'link': 'https://nah.gov.hu/admin/staticmedia/Reszletezo_okiratok/RO1-240208-1-1529-2019-UA-HJ-13835163_a.pdf#page=1',
                     'city': 'Vecsés',
                     'rows': ['MSZ EN ISO 6892-1:2020 · Metals · tensile test · maximum 400 kN · annex 1, 2024-02-08',
                              'MSZ EN ISO 4136:2022 · Transverse tensile test · maximum 400 kN · annex 1, '
                              '2024-02-08']}}

# The published category list includes individuals. Only include recognisable
# legal entities and institutions. Unknown forms require a separate review.
ORG = re.compile(
    r"\b(?:kft|nyrt|zrt|rt|bt|kkt|gmbh|sro|ltd|korlátolt felelősségű|részvénytársaság|"
    r"egyetem|tudományegyetem|kormányhivatal\w*|kórház\w*|igazgatóság\w*|hivatal\w*|"
    r"hatóság\w*|egyesület\w*|alapítvány\w*|kutatóközpont\w*|kutatóintézet\w*|"
    r"szövetkezet\w*|minisztérium\w*|főkapitányság\w*|szövetség\w*)\b", re.I)
PERSON = re.compile(r"@|\b(?:e\. *v\.|egyéni vállalkoz|magánszemély|egyéni cég)", re.I)


def public_page(path):
    # These are the JSON documents rendered by the public NAH category links.
    if not re.fullmatch(r"hu/kategoriak/(?:[a-z0-9-]+/)?", path):
        raise ValueError("Unexpected category URL")
    response = requests.get(BASE + "admin/api/content/" + path, timeout=(15, 170))
    response.raise_for_status()
    payload = response.json()["responseData"]
    if payload["template"] != "categories_list":
        raise ValueError("Unexpected category document")
    return payload["data"]


def read_category(category):
    path = category["url"]
    total = category["children_count"]
    entries = public_page(path)["organizations"] if total else []
    if len(entries) != total:
        raise ValueError(f"{path} expected {total}, got {len(entries)}")
    records = []
    for entry in entries:
        name = " ".join(entry["name"].split())
        reg = entry["nah_number"].strip()
        profile = entry["url"]
        if not ORG.search(name) or PERSON.search(name):
            continue
        if not re.fullmatch(r"(?:NAH-\d{1,2}-\d{3,5}|HU-V-\d{4})/\d{4}(?:/K)?", reg):
            raise ValueError(f"{path} unexpected ID pattern")
        if not re.fullmatch(r"hu/szervezet/[\w-]+/", profile):
            raise ValueError(f"{path} unexpected profile URL")
        records.append(dict(name=name, reg=reg, link=BASE+profile, city="", rows=[]))
    print(path, len(records), "/", total, flush=True)
    return records


def collect():
    categories = [c for c in public_page(ROOT)["categories"] if c["url"] not in EXCLUDED]
    if len(categories) != 11 or not any(c["url"] == TESTING for c in categories):
        raise ValueError("Testing directory is missing")
    categories.sort(key=lambda c: -c["children_count"])
    with ThreadPoolExecutor(max_workers=2) as pool:
        return categories, list(pool.map(read_category, categories))


MONTHS = "januar februar marcius aprilis majus junius julius augusztus szeptember oktober november december".split()
STATUS_WORDS = re.compile(
    r"\b(?:visszavon|felfug|fuggeszt|megszun|szunetel|ervenytelen|korlatoza|korlatozt|"
    r"hatalyvesz|felold|lemond|helyreall|visszaall|lejart)\w*\b")
PENDING = "NAH profile requires a status review. Verify the decision, affected activities and dates with NAH."

# Reviewed status terms in profile order followed by document titles. A scope
# reduction alone does not establish a suspension. A later lifting can end one.
# A changed sequence or missing decision date requires another review.
STATUS_REVIEW = {
    "NAH-1-0957/2024": ("felfuggesztese felfuggesztesenek megszuntetese felfuggesztese", "2026-10-08", "partial suspension"),
    "NAH-1-1035/2022": ("visszavonta visszavont", "2026-07-30", "withdrawal"),
    "NAH-1-1111/2023": ("visszavonta visszavont", "2026-08-27", "withdrawal"),
    "NAH-1-1125/2024": ("visszavonta visszavont", "2026-08-13", "withdrawal"),
    "NAH-1-1269/2024": ("felfuggesztese visszavonta visszavont", "2026-07-30", "withdrawal"),
    "NAH-1-1540/2024": ("felfuggesztese", "2024-10-10", "partial suspension"),
    "NAH-1-1615/2023": ("visszavonta visszavont", "2026-01-08", "withdrawal"),
    "NAH-1-1690/2022": ("visszavonta visszavont", "2026-02-05", "withdrawal"),
    "NAH-1-1691/2022": ("visszavonta visszavont", "2026-02-05", "withdrawal"),
    "NAH-1-1739/2023": ("felfuggesztette felfuggesztett", "2026-06-04", "full suspension"),
    "NAH-1-1787/2021": ("visszavonta visszavont", "2026-01-22", "withdrawal"),
    "NAH-1-1798/2021": ("visszavonta", "2026-02-05", "withdrawal"),
    "NAH-1-1835/2023": ("felfuggesztette visszavonta visszavont", "2026-06-30", "withdrawal"),
    "NAH-1-1838/2023": ("visszavonta visszavont", "2026-07-02", "withdrawal"),
    "NAH-1-1881/2026": ("visszavonta visszavont", "2026-10-15", "withdrawal"),
    # The October decision explicitly ended the February suspension.
    "NAH-1-1901/2022": ("felfuggeszteset felfuggesztesenek megszunteteset", "2023-10-19", None),
    "NAH-1-1911/2022": ("visszavonta visszavont", "2026-01-08", "withdrawal"),
    "NAH-2-0295/2024": ("visszavonta visszavont", "2026-06-18", "withdrawal"),
    "NAH-2-0321/2024": ("felfuggesztette visszavonta visszavont", "2026-07-23", "withdrawal"),
    "NAH-2-0322/2024": ("visszavonta visszavont", "2026-04-09", "withdrawal"),
    # The full suspension has an explicit end date, 26 November inclusive.
    "NAH-2-0364/2022": ("felfuggesztve", "2026-11-26", None),
    "NAH-2-0369/2023": ("visszavonta visszavont", "2026-06-04", "withdrawal"),
    "NAH-3-0044/2023": ("visszavonta visszavont", "2026-03-12", "withdrawal"),
    "NAH-6-0045/2022/K": ("visszavonta visszavont", "2026-08-13", "withdrawal"),
    "NAH-6-0071/2023/K": ("visszavonasa", "2026-07-13", "partial withdrawal"),
}


def fold(value):
    plain = unicodedata.normalize("NFKD", value.casefold()).encode("ascii", "ignore").decode()
    return " ".join(re.findall(r"[a-z0-9]+", plain))


def status_notice(reg, start, end, profile, titles, as_of):
    # These terms refer to a withdrawn standard and a suspended ceiling.
    if reg == "NAH-1-1000/2024":
        profile = profile.replace("visszavont szabvany megjeloles torlese", "")
    if reg == "NAH-6-0076/2026/K":
        profile = profile.replace("felfuggesztett mennyezet", "")
    events = " ".join(STATUS_WORDS.findall(profile + " " + titles))
    if reg in STATUS_REVIEW:
        expected, issued, action = STATUS_REVIEW[reg]
        day = date.fromisoformat(issued)
        printed = f"{day.year} {MONTHS[day.month-1]} {day.day}"
        if expected == "felfuggesztve" and not action:
            printed += " ig"
        if expected != events or not re.search(r"\b" + printed + r"\b", profile):
            return PENDING
        if action:
            return f"NAH records a {action} decision dated {issued}. Check later decisions and scope with NAH."
        if as_of <= day:
            return PENDING
    elif events:
        return PENDING
    if as_of < start:
        return f"NAH lists a validity period starting {start}. Verify current status with NAH."
    if as_of > end:
        return f"NAH lists a validity period ending {end}. Any subsequent accreditation is unconfirmed."
    return None


# These profiles and their published annexes cited different identifiers.
# Keep the authority profile, but never treat these PDFs as positive evidence.
DOCUMENT_CHECKS = {
    "NAH-1-1422/2024": "NAH-1-1422/2022",
    "NAH-5-0024/2023/K": "NAH-5-0024/2023",
    "NAH-6-0066/2021/K": "NAH-6-0066/2026/K",
}


def check_profile(record, as_of):
    path = record["link"].removeprefix(BASE)
    if not re.fullmatch(r"hu/szervezet/[\w-]+/", path):
        raise ValueError("Unexpected NAH profile path")
    response = requests.get(BASE + "admin/api/content/" + path, timeout=(12, 45), allow_redirects=False)
    response.raise_for_status()
    payload = response.json()["responseData"]
    profile, reg = payload["data"], record["reg"]
    if (payload["template"] != "organization" or profile["nah_number"].strip() != reg or
            fold(profile["name"]) != fold(record["name"])):
        raise ValueError("Check NAH profile identity " + reg)
    dates = re.findall(r"\b(20\d\d)\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})\b", profile["valid"])
    text = fold(BeautifulSoup(profile["html"] or "", "html.parser").get_text(" ", strip=True))
    if len(dates) != 2 or not text:
        raise ValueError("Check NAH validity and notes " + reg)
    start, end = (date(*map(int, parts)) for parts in dates)
    if start > end:
        raise ValueError("Invalid NAH period " + reg)
    docs = [(fold(doc["title"] or ""), doc.get("url")) for doc in profile["documents"]]
    titles = " ".join(title for title, _ in docs)
    notice = status_notice(reg, start, end, text, titles, as_of)
    if notice:
        record.update(restricted=True, status=notice, rows=[])
    elif reg in DOCUMENT_CHECKS:
        other = DOCUMENT_CHECKS[reg]
        record["status"] = f"The NAH profile matches this registration. The annex checked on 2026-12-28 prints {other}. Confirm the correct document with NAH."
    if reg in REVIEWED and not notice:
        current = [url for title, url in docs if "hatalyos" in title.split()]
        if REVIEWED[reg]["link"].split("#")[0] not in current:
            raise ValueError("NAH reviewed annex no longer marked current " + reg)


def check_profiles(records):
    # Only the public profiles linked by the selected category pages. Keep
    # request starts apart, bound outstanding requests and discard all HTML.
    as_of = datetime.now(ZoneInfo("Europe/Budapest")).date()
    with ThreadPoolExecutor(max_workers=3) as pool:
        pending = []
        for record in records:
            if len(pending) == 3:
                pending.pop(0).result()
            pending.append(pool.submit(check_profile, record, as_of))
            time.sleep(1.05)
        for future in pending:
            future.result()


def status_scope(records):
    withheld = sum(bool(r.get("restricted")) for r in records)
    return (f"{withheld} registrations with status or validity concerns are available by exact number only. "
            "Check the authority for current status, suspensions, sites and limits.")


def snapshot(categories, groups):
    records = {}
    stats = []
    for category, group in zip(categories, groups, strict=True):
        if group is None:
            raise ValueError("Incomplete publication, leaving previous snapshot in place")
        for record in group:
            if record["reg"] in records:
                raise ValueError("Duplicate registration in the NAH directory")
            records[record["reg"]] = record
        stats.append({"category": category["title"], "published": category["children_count"], "included": len(group)})
    check_profiles(records.values())
    for reg, review in REVIEWED.items():
        record = records.get(reg)
        if not record:
            print("Check registration", reg, file=sys.stderr)
            continue
        if record.get("restricted"):
            continue
        data = requests.get(review["link"].split("#")[0], timeout=55)
        data.raise_for_status()
        if hashlib.sha256(data.content).hexdigest() != review["sha256"]:
            print("Annex changed, withholding reviewed labels for", reg, file=sys.stderr)
            continue
        record.update(evidence=record["link"], link=review["link"], city=review["city"], rows=review["rows"])
    testing = next(s for s, c in zip(stats, categories) if c["url"] == TESTING)
    total = sum(c["published"] for c in stats)
    references = sum(bool(r["rows"]) for r in records.values())
    return {
        "code": "HU", "source": BASE + ROOT, "terms": "https://njt.jog.gov.hu/jogszabaly/2015-124-00-00",
        "basis": (
            "NAH’s statutory public register, Act CXXIV of 2015 §12(1)–(2). Limited to disseminating "
            "non-personal organisation identifiers, status notices and links under Fundamental Law VI(3), Act CXII of 2011 "
            "§3(5) and Act CI of 2023 §1(3)(a). No licence for copying scope documents is assumed."
        ),
        "authorityReferences": [
            "https://www.kozadatportal.hu/publicdata/show?id=15833820-000001",
            "https://njt.jog.gov.hu/jogszabaly/2011-4301-02-00",
            "https://njt.jog.gov.hu/jogszabaly/2011-112-00-00",
            "https://njt.jog.gov.hu/jogszabaly/2023-101-00-00",
            "https://njt.jog.gov.hu/jogszabaly/1999-76-00-00",
        ],
        "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "extent": "directory",
        "scope": (
            f"Read all {total} published entries in 11 NAH categories. Retained {len(records)} organisation "
            f"identifiers, including {testing['included']} of {testing['published']} testing entries. "
            "Excluded individuals, ambiguous names, management systems and proficiency testing providers. "
            f"{references} registrations have separately reviewed annex examples. "
            + status_scope(records.values())
        ),
        "categories": stats,
        "records": [records[k] for k in sorted(records)],
    }


def publish(data):
    temporary = TARGET.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    temporary.replace(TARGET)
    print(data["scope"])


if __name__ == "__main__":
    publish(snapshot(*collect()))
