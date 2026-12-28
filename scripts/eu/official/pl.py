"""Refresh PCA BIP testing and calibration directories. Requires requests and beautifulsoup4."""
import hashlib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote, urljoin
import requests
from bs4 import BeautifulSoup

BASE = "https://bip.pca.gov.pl"
DIRECTORY = BASE + "/wykazy-i-archiwa/akredytacje-aktywne/laboratoria-badawcze"
CALIBRATION = BASE + "/wykazy-i-archiwa/akredytacje-aktywne/laboratoria-wzorcujace"
TARGET = Path(__file__).resolve().parents[3] / "data/eu/official/pl.json"

# Hand-checked annex editions. Never carry the method labels over to an
# unreviewed replacement. The publication URL may change even for identical PDFs.
REVIEWED = {
    "AB 342": ("dc99d3f77ebb41e7e217fb0f0f50c0a2b09cc8ece5ed4582b8ff3f1eee5ebb1f", 2, [
        "PN-EN ISO 6892-1:2020-05 · Method B · room-temperature tensile test · maximum 350 kN · issue 26",
    ]),
    "AB 792": ("ede86667be111cacd2348ea4cba22b688f472f0f45a317156e0692700fab6191", 5, [
        "PN-EN ISO 6892-1:2020-05 · Metals · room-temperature tensile test · maximum 200 kN · issue 19",
        "PN-EN ISO 6892-2:2018-08 · Metals · elevated-temperature tensile test · maximum 200 kN · issue 19",
    ]),
    "AB 1869": ("10b9752c2a8eef9296cddacfd6dfbf5c4f725b20e55036e5a6ff70ac469b688d", 2, [
        "PN-EN ISO 6892-1:2020-05 · Method B · metals and alloys · room-temperature tensile test · maximum 250 kN · issue 5",
    ]),
}


def document(session, url):
    res = session.get(url, timeout=35)
    res.raise_for_status()
    return BeautifulSoup(res.content, "html.parser")


def listing(session, directory=DIRECTORY):
    # This is the public, anonymous "Szukaj" form with no filters.
    if directory not in (DIRECTORY, CALIBRATION):
        raise ValueError("Check PCA publication")
    page = document(session, directory)
    form = page.find("searchaccreditations")
    url = urljoin(BASE, json.loads(form[":form-url"]))
    if url != directory + "/search-form.html":
        raise ValueError("Check PCA publication and form changes")
    headers = {"Accept": "application/json", "X-Requested-With": "XMLHttpRequest", "Referer": directory}
    csrf = page.find("meta", attrs={"name": "csrf-token"})
    if csrf:
        headers["X-CSRF-TOKEN"] = csrf["content"]
    elif "XSRF-TOKEN" in session.cookies:
        headers["X-XSRF-TOKEN"] = session.cookies["XSRF-TOKEN"]
    res = session.post(url, headers=headers, json={}, timeout=45)
    res.raise_for_status()
    data = res.json()
    items = data["results"]
    if not items or len(items) != int(data["total"]) or len(set(r["number"] for r in items)) != len(items):
        raise ValueError("Incomplete or duplicate PCA directory")
    return items


def record(session, item):
    reg = item["number"]
    address = re.fullmatch(r".*;\s*\d\d-\d\d\d\s+([^,;0-9]+)", item["address"])
    name = " ".join(item["organization"].split())
    lab = " ".join(item["entity"].split())
    link = urljoin(BASE, quote(item["url"], safe="/,"))
    if not (re.fullmatch(r"AB \d{3,4}", reg) and address and name and lab
            and link == DIRECTORY + "/" + quote(reg) + ",podmiot.html"):
        raise ValueError("Unexpected PCA record " + reg)
    # AB 044 embeds a street address in the organisation label. The lab
    # label alone already contains the full organisational identity.
    if reg == "AB 044" and lab.startswith("Stowarzyszenie Elektryków Polskich "):
        name = lab
    if re.search(r"@|https?://|\d{2}-\d{3}\b|\b(?:ul|al)\.\s", name + " " + lab, re.I):
        raise ValueError("Check embedded contact data in " + reg)
    if lab.casefold() not in name.casefold():
        name += " · " + lab
    result = dict(reg=reg, name=name, city=address[1].strip(), link=link, rows=[])
    if reg in REVIEWED:
        digest, page, labels = REVIEWED[reg]
        doc = document(session, link)
        pdfs = [urljoin(link, a["href"]) for a in doc.find_all("a", href=True)
                if a.get_text(strip=True) == reg]
        if len(pdfs) == 1 and pdfs[0].startswith(BASE + "/storage/file/e-accreditations/"):
            pdf = session.get(pdfs[0], timeout=35)
            pdf.raise_for_status()
            if hashlib.sha256(pdf.content).hexdigest() == digest:
                result.update(link=pdfs[0] + "#page=" + str(page), evidence=link, rows=labels)
    return result


def calibration_record(item):
    # Keep only the public accreditation number, link, category and clear
    # organisational labels. Some AP business names identify individuals.
    reg = item["number"]
    link = urljoin(BASE, quote(item["url"], safe="/,"))
    if not (re.fullmatch(r"AP \d{3,4}", reg)
            and link == CALIBRATION + "/" + quote(reg) + ",podmiot.html"):
        raise ValueError("Check PCA calibration reference " + reg)
    title = " ".join(item["organization"].split())
    company = re.search(
        r"\b(?:sp\.?\s*z\s*o\.?\s*o\.?|spółka z ograniczoną odpowiedzialnością|"
        r"spółka akcyjna|s\.\s*a\.)\s*$", title, re.I)
    institution = re.match(
        r"^(?:Instytut |Okręgowy Urząd Miar |Główny Urząd Miar|Urząd Dozoru Technicznego|"
        r"Transportowy Dozór Techniczny|Centralne Laboratorium Ochrony Radiologicznej)", title)
    if not (company or institution) or re.search(r"@|https?://|\d{2}-\d{3}\b|\b(?:ul|al)\.\s", title, re.I):
        title = "PCA calibration laboratory " + reg
    return dict(reg=reg, name=title, city="", link=link, category="Calibration laboratory", rows=[])


def snapshot(session, testing, calibration):
    records = [record(session, r) for r in testing]
    records.extend(calibration_record(r) for r in calibration)
    if not testing or not calibration or len({r["reg"] for r in records}) != len(records):
        raise ValueError("Incomplete or overlapping PCA publication")
    covered = {r["reg"] for r in records if r["rows"]}
    for code in sorted(set(REVIEWED) - covered):
        print(f"{code}: check for a changed annex or registration", file=sys.stderr)
    stamp = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    return {
        "code": "PL", "source": DIRECTORY,
        "dataset": {"url": CALIBRATION, "title": "PCA BIP · Laboratoria wzorcujące", "checkedAt": stamp},
        "terms": "https://api.sejm.gov.pl/eli/acts/DU/2021/1641/text.html",
        "basis": "PCA Public Information Bulletin (BIP). No specific reuse conditions identified for the directory. See the Polish Open Data Act, Article 11(5), subject to Article 6. Only directory facts and selected method labels are retained.",
        "checkedAt": stamp,
        "extent": "directory",
        "scope": f"All {len(testing):,} testing (AB) and {len(calibration):,} calibration (AP) entries in the PCA active directories. AP profiles use generic labels where organisational identity is unclear and supply no method data. Selected testing methods for {len(covered)} registrations. Check annexes for current status, partial suspensions, sites and limits.",
        "records": records,
    }


def save(snapshot):
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    temporary = TARGET.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    temporary.replace(TARGET)
    print(snapshot["scope"])


if __name__ == "__main__":
    with requests.Session() as session:
        save(snapshot(session, listing(session), listing(session, CALIBRATION)))
