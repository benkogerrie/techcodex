"""Refresh facts about public SNAS testing decisions without importing scopes.

The Slovak list of accredited bodies links its public AIS report. Read the
same JSON as its table, never an old document link or a third-party index.
"""
from datetime import datetime, timezone
import json
from pathlib import Path
import re

import requests
from bs4 import BeautifulSoup


TARGET = Path(__file__).resolve().parents[3] / "data/eu/official/sk.json"
SOURCE = "https://www.snas.sk/oznamy-snas/zoznam-akreditacii"
REPORT = "https://ais.snas.sk/web-report?lang=sk&type=valid"
TABLE = "https://ais.snas.sk/api/web/list?type=valid"
# Keep the two previously reviewed holder-published references only for the
# matching named legal entity, certificate start date and member number.
REVIEWED = {
    "S-012": ("NIPPON STEEL SLOVAKIA s. r. o.", 27, "2026-10-27"),
    "S-026": ("Výskumný ústav dopravný, a.s.", 33, "2025-08-27"),
}
ENTITY = re.compile(
    r"\b(?:s\.?\s*r\.\s*o|a\.\s*s|n\.\s*o)\b|štátny|úrad|akciov|ústav|finančn|"
    r"univerz|štátna|centrum|služieb|podnik|výskum|spoločnosť|inštitút|riaditeľstvo|university|"
    r"kontrola|ministerstvo|slovenská správa ciest|železnice|Центр|КАЗЦИНК|ООО|inšpekcia|"
    r"^Uz-Kor Gas Chemical$", re.I)


def listing():
    with requests.Session() as session:
        page = session.get(SOURCE, timeout=30)
        page.raise_for_status()
        doc = BeautifulSoup(page.content, "html.parser")
        if not any(a["href"] in (REPORT, "https://ais.snas.sk/web-report?type=valid&lang=sk")
                   for a in doc.select("a[href]")):
            raise ValueError("Check SNAS report location")
        response = session.get(TABLE, headers={"Referer": REPORT}, timeout=45)
        response.raise_for_status()
        data = response.json()
        if response.url != TABLE or data["success"] is not True:
            raise ValueError("Check AIS publication")
        return data["responseData"]


def snapshot(items, previous, now):
    stamp = now.isoformat(timespec="seconds").replace("+00:00", "Z")
    groups = {}
    seen = set()
    for item in items:
        reg = item["certificateNumber"]
        testing = item["accreditationFieldId"] == 2
        if testing != bool(re.fullmatch(r"S-\d{3,4}", reg)):
            raise ValueError("Check SNAS category")
        if not testing:
            continue
        member = int(item["registeredMemberNumber"])
        holder = " ".join(item["subjectTitle"].split())
        start = datetime.fromisoformat(item["validFrom"]).date()
        end = datetime.fromisoformat(item["validTo"]).date() if item["validTo"] else None
        status = item["certificateStatus"]
        if (not holder or re.search(r"[@<>]|https?://", holder) or
                start > now.date() or (end and end < now.date()) or
                status not in {"valid", "partially_suspended"} or
                item["withdrawalEffectiveDate"] or item["withdrawalDecisionNumber"] or
                (status == "valid" and (item["suspensionDecisionNumber"] or item["suspensionEffectiveDate"]))):
            raise ValueError("Review SNAS decision " + reg)
        # A certificate can have multiple dated decisions with the same ID.
        event = (item["certificateId"], start)
        if event in seen:
            raise ValueError("Repeated SNAS decision " + reg)
        seen.add(event)
        groups.setdefault(reg, []).append((holder, member, start.isoformat(), end, status))
    examples = {r["reg"]: r for r in previous["records"] if r["rows"]}
    prior = sum(r["reg"].startswith("S-") for r in previous["records"])
    if len(groups) < max(150, prior * .9):
        raise ValueError("Review drop in public SNAS testing population")
    records = []
    for reg, group in sorted(groups.items()):
        if len({(holder, member) for holder, member, *_ in group}) != 1:
            raise ValueError("Conflicting SNAS certificate holders " + reg)
        holder, member, start, end, status = group[0]
        if not ENTITY.search(holder):
            holder = "SNAS testing laboratory " + reg
        row = dict(reg=reg, name=holder, city="", category="Testing laboratory", link=REPORT, rows=[])
        if any(grant[-1] == "partially_suspended" for grant in group):
            row.update(restricted=True, status="SNAS partial suspension. Check affected activities before use.")
        elif len(group) > 1:
            row["status"] = "Multiple SNAS decisions for this number. Check each entry."
        elif not end:
            row["status"] = "SNAS shows no end date. Verify the decision."
        elif reg in examples and REVIEWED.get(reg) == (holder, member, start):
            row.update({k: examples[reg][k] for k in ("link", "city", "rows")})
        records.append(row)
    reviewed = sum(bool(r["rows"]) for r in records)
    restricted = sum(bool(r.get("restricted")) for r in records)
    return {
        "code": "SK", "source": REPORT, "terms": "https://www.snas.sk/o-snas/povinne-informacie",
        "basis": "SNAS publishes accreditation decision information under Act 53/2023 §3(7)(k). "
                 "The index identifies decisions and organisations under Act 185/2015 §5(a,b). "
                 "No general licence for republishing the register or annexes is assumed. "
                 "Selected SNAS annexes are hosted by the certificate holders.",
        "authorityReferences": [SOURCE, "https://static.slov-lex.sk/static/SK/ZZ/2023/53/20230401.print.html",
                                "https://static.slov-lex.sk/static/SK/ZZ/2015/185/20230201.print.html"],
        "checkedAt": stamp, "extent": "directory",
        "attribution": "Slovenská národná akreditačná služba · AIS · testing decisions · " + stamp[:10],
        "scope": f"{len(records)} testing certificate numbers from {len(seen)} entries in the SNAS valid report. "
                 f"{restricted} partial suspensions appear by exact number only. "
                 f"Selected method references for {reviewed} registrations. "
                 "Enter the S-number in the official report and check the current decision and annex.",
        "records": records,
    }


def save(data):
    temporary = TARGET.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    temporary.replace(TARGET)
    print(data["scope"])


if __name__ == "__main__":
    save(snapshot(listing(), json.loads(TARGET.read_text(encoding="utf-8")), datetime.now(timezone.utc)))
