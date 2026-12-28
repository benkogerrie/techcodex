"""Refresh public NAH organisation links (requires requests). No bulk annex downloads.

Run python3 scripts/eu/official/hu.py. Public counts include individuals.
Only organisations in complete, direct category lists are eligible.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import sys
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
    for reg, review in REVIEWED.items():
        record = records.get(reg)
        if not record:
            print("Check registration", reg, file=sys.stderr)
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
            "non-personal organisation identifiers and links under Fundamental Law VI(3), Act CXII of 2011 "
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
            "Check the authority for current status, suspensions, sites and limits."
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
