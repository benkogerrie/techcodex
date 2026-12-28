"""Refresh the public Lithuanian directory linked by data.gov.lt, dataset 417.

Only public names, IDs, categories and restriction notices. No contacts or
national scope republication. The catalogue currently points to an HTTP service.
"""
from datetime import datetime, timezone
import json
from pathlib import Path
import re
from uuid import UUID
import xml.etree.ElementTree as ET
import requests
from fetch_public import fetch_public

CATALOG = "https://data.gov.lt/datasets/417/resource/7371"
DOWNLOAD = "https://data.gov.lt/datasets/417/distribution/7371/download/"
BASE = "http://db.nab.lt/ais/"
TARGET = Path(__file__).resolve().parents[3] / "data/eu/official/lt.json"
# Publication dates for the two individually reviewed certificate holders.
REVIEWED = {
    "LA.176-01": ([2026, 2, 2], "Vandens tyrimai"),
    "LA.01.138": ([2026, 6, 16], "Nacionalinė visuomenės sveikatos priežiūros laboratorija"),
}
CATEGORIES = {
    "experiment.laboratory": "Testing laboratory",
    "calibration.laboratory": "Calibration laboratory",
    "medicine.laboratory": "Medical laboratory",
    "control.institution": "Inspection body",
    "product.certification.institution": "Product certification",
    "management.systems.certification.institution": "Management system certification",
    "person.certification.institution": "Personnel certification",
    "emas.evaluator": "EMAS verifier",
    "validation.verification.institution": "Validation and verification",
}

def verify_catalogue(session):
    target = BASE + "accreditation"
    response = fetch_public(DOWNLOAD, session=session, expected=(301, 302, 303, 307, 308, 500))
    if response.status_code != 500:
        if response.headers.get("location") != target:
            raise ValueError("Review the data.gov.lt distribution target")
        return
    if "Retry-After" in response.headers:
        raise ValueError("data.gov.lt: HTTP 500 with Retry-After")
    # The same publisher also lists this exact distribution in its DCAT export.
    # Only use it to verify the route. Still fetch every live register page.
    dataset = "https://data.gov.lt/datasets/417/"
    rdf = "{http://www.w3.org/1999/02/22-rdf-syntax-ns#}"
    dcat = "{http://www.w3.org/ns/dcat#}"
    root = ET.fromstring(fetch_public(dataset + "dcat-ap.rdf", session=session).content)
    matches = [item for record in root.findall(dcat + "Dataset") if record.get(rdf + "about") == dataset
               for item in record.findall(f"{dcat}distribution/{dcat}Distribution") if item.get(rdf + "about") == CATALOG]
    if len(matches) != 1 or any([link.get(rdf + "resource") for link in matches[0].findall(dcat + key)] != [target]
                               for key in ("accessURL", "downloadURL")):
        raise ValueError("Review the data.gov.lt DCAT distribution target")
    print("Catalogue redirect returned HTTP 500. Verified dataset 417, resource 7371 via DCAT.")


def page(session, start):
    params = {"draw": start // 50 + 1, "start": start, "length": 50,
              "searchType": "", "search[value]": "", "search[regex]": "false"}
    for i, key in enumerate(["id","number","holder","suspensionDate","cancellationDate","address",
                             "certificate","validToStr","documents","id"]):
        enabled = str(i not in (0,1,8,9)).lower()
        for field, value in {"data": key, "name": "", "searchable": enabled, "orderable": enabled,
                             "search[value]": "", "search[regex]": "false"}.items():
            params[f"columns[{i}][{field}]"] = value
    response = fetch_public(BASE + "rest/accreditation", session=session, params=params)
    data = response.json()
    if data["recordsStart"] != start or data["draw"] != params["draw"]:
        raise ValueError("Check LASA pagination")
    return data["recordsFiltered"], data["data"]


def project(row, examples):
    reg = row["certificate"].strip().removeprefix("Nr. ")
    name = " ".join(row["holder"].split())
    if not (row["visibleToRegularUsers"] is True and re.fullmatch(r"(LA[.0-9-]+|LT-V-\d+)", reg)
            and 1 < len(name) < 400 and not re.search(r"[<>@]", name)):
        raise ValueError("Check changed directory format")
    result = dict(reg=reg, name=name, city="", link=CATALOG, rows=[],
                  category=CATEGORIES[row["type"]["name"]], authorityId=str(UUID(row["id"])))
    # Same public profile and document routes as the government's table.
    # Preserve the government HTTPS catalogue as the canonical source.
    urls = [("profile", BASE + "accreditation/" + result["authorityId"])]
    if not result.get("authorityId"):
        raise ValueError("Missing LASA registration link")
    for doc in row.get("documents") or []:
        if doc.get("contentType") != "application/pdf":
            continue
        urls.append(("document", BASE + "document/" + str(UUID(doc["id"]))))
    result["officialLinks"] = [dict(kind=kind, url=url, check="listed") for kind,url in dict.fromkeys(urls)]
    notices = []
    for field, label in [("suspensionDate","Suspension"), ("cancellationDate","Withdrawal")]:
        period = (row[field] or "").strip()
        if period:
            if len(period) > 160 or re.search(r"[<>@]", period):
                raise ValueError("Review status notice")
            notices.append(label + " notice · " + period)
    if notices:
        result.update(restricted=True, status=" / ".join(notices))
    elif reg in REVIEWED and reg in examples:
        stamp, holder = REVIEWED[reg]
        if row["updated"][:3] == stamp and holder in name:
            old = examples[reg]
            if old.get("checkedAt"):
                result.update(checkedAt=old["checkedAt"])
            result.update(link=old["link"], rows=old["rows"], city=old["city"], evidence=old.get("evidence",CATALOG))
    return result


def main():
    old = json.loads(TARGET.read_text(encoding="utf-8"))
    examples = {r["reg"]:r for r in old["records"] if r["rows"]}
    records = []
    with requests.Session() as session:
        verify_catalogue(session)
        total = None
        while total is None or len(records) < total:
            count, rows = page(session, len(records))
            if not rows or count > 2000 or (total is not None and count != total):
                raise ValueError("LASA dataset changed during retrieval")
            total = count
            records.extend(project(r, examples) for r in rows)
    if len(records) != total or len({r["reg"] for r in records}) != total or len({r["authorityId"] for r in records}) != total:
        raise ValueError("Incomplete or duplicate LASA result")
    if len(records) < len(old["records"]) * .9:
        raise ValueError("Review drop in public register count")
    stamp = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00","Z")
    for record in records:
        for link in record["officialLinks"]:
            link["checkedAt"] = stamp
    tests = sum(r["category"] == "Testing laboratory" for r in records)
    n = sum(bool(r["rows"]) for r in records)
    out = dict(code="LT", checkedAt=stamp, extent="directory", source=CATALOG,
               terms="https://e-seimas.lrs.lt/rs/actualedition/TAIS.94745/CMMFTTHHZs/format/ISO_PDF/#page=8",
               attribution="Lithuanian Accreditation and Standardization Agency · data.gov.lt 417 · retrieved " + stamp[:10],
               basis="Public directory identified as open data by LASA. Article 8 of the Lithuanian public data reuse law. TechCodex selected organisational facts and linked documents. No endorsement. The catalogue delivers the registry over HTTP. Confirm the original before relying on it.",
               scope=f"All {total} default public results, including {tests} testing laboratories. Selected methods for {n} certificates. Restricted entries are available by exact ID. Suspended and withdrawn lists are separate.",
               records=records)
    tmp = TARGET.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(out, ensure_ascii=False, separators=(",",":"))+"\n",encoding="utf-8")
    tmp.replace(TARGET)
    print(out["scope"])

if __name__ == "__main__":
    main()
