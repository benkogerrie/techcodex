"""Reproduce the two MASAF directory extracts. Requires requests and pdftotext.
Never request Accredia data. Review new ministerial editions before updating pins.
"""
from collections import defaultdict
from datetime import date, datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

import requests

TARGET = Path(__file__).resolve().parents[3] / "data/eu/official/it.json"
SOURCE = "https://www.masaf.gov.it/flex/cm/pages/ServeBLOB.php/L/IT/IDPagina/24160"
TERMS = "https://www.masaf.gov.it/flex/cm/pages/ServeBLOB.php/L/IT/IDPagina/6"
DOCUMENTS = [
    ("Olive oil", "https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/1%252F8%252F8%252FD.4dc922e42ea50c28c203/P/BLOB%3AID%3D24160/E/pdf?mode=download",
     "d7eda5fad61bde27368d4d2d9da6721b27af99e09a1917f71f1ad6eb29e1e1c3", 123),
    ("Wine", "https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/1%252F7%252Fb%252FD.2880170c866b75930cd3/P/BLOB%3AID%3D24160/E/pdf?mode=download",
     "66debf7caadc0dafd439ecf22d987a3401b7dd8b85d7b28698ac32f9776aadb1", 111),
]
MONTHS = "gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre".split()
# Short organisation labels from manually reviewed multi-line names.
LABELS = {
    "00117": "Laboratorio della Struttura zootecnia, produzioni lattierocasearie e laboratori",
    "00285": "CoRFiLaC", "00347": "ISVEA Srl", "00750": "CRFSA",
    "0111": "Istituto Zooprofilattico Sperimentale dell’Abruzzo e del Molise",
    "0271": "Agenzia regionale per la protezione ambientale delle Marche",
    "1239": "Agenzia per l’innovazione nel settore agroalimentare e della pesca",
    "00613": "Centro di Ricerca per l’Eccellenza della Birra",
}
# Avoid personal labels and appointments bearing individual names.
OMIT = {"00327", "00352", "00358", "00694", "00962", "0439", "0462", "0487", "0775", "1217"}
CODE = re.compile(r"Codice\s+ACCREDIA\s+(\d+)\s+Sede\s+([A-Z])\s*$")
EXPIRY = re.compile(r"Scadenza\s+(\d+)\s+([a-z]+)\s+(\d{4})")


def extract(raw, sector, url, expected):
    content = subprocess.run(["pdftotext", "-layout", "-", "-"], input=raw,
                             stdout=subprocess.PIPE, check=True).stdout.decode("utf-8")
    found = []
    for page, page_text in enumerate(content.split("\f"), start=1):
        lines = page_text.splitlines()
        for index, line in enumerate(lines):
            match = CODE.search(line)
            if not match:
                continue
            reg, site = match.groups()
            title = LABELS.get(reg, line[:match.start()].strip())
            details = []
            for item in lines[index+1:index+9]:
                if CODE.search(item) or "Telefono" in item or "@" in item:
                    break
                details.append(item.strip())
            end = EXPIRY.search(" ".join(details))
            expiry = date(int(end[3]), MONTHS.index(end[2])+1, int(end[1])) if end else None
            locality = next((x for x in details if re.match(r"^\d{5}\s", x)), "")
            city = re.split(r"\s{2,}|\s*\([A-Z]{2}\)|\s*\(Scadenza", locality[6:].strip())[0].lstrip("– ")
            found.append((reg, site, title, city, expiry, sector, url + "#page=" + str(page)))
    if len(found) != expected:
        raise ValueError("Check MASAF layout for " + sector)
    return found


def select(entries, as_of):
    groups = defaultdict(list)
    for row in entries:
        groups[int(row[0])].append(row)
    for _, group in sorted(groups.items()):
        reg, site, name, city, end, _, link = group[0]
        # Distinct codes can differ only by a leading zero. Never pad or
        # collapse those codes. Omit ambiguous, past and multi-site entries.
        if (reg in OMIT or not city or not end or end <= as_of or
            len({(n, place, lab.casefold(), town, expiry) for n, place, lab, town, expiry, _, _ in group}) != 1):
            continue
        if re.search(r"@|https?://|\d{5}", name + " " + city):
            raise ValueError("Review MASAF contact details")
        sectors = " / ".join(x[5] for x in group)
        yield {"reg": reg, "name": name, "city": city, "link": SOURCE, "evidence": link,
               "siteCode": site, "category": f"{sectors} · site {site} · MASAF list 2026-09-23",
               "status": f"MASAF lists expiry {end}. Check current status.",
               "rows": []}


def main():
    data = json.loads(TARGET.read_text(encoding="utf-8"))
    retained = [r for r in data["records"] if r["link"] != SOURCE]
    if [r["reg"] for r in retained] != ["01199", "01224"]:
        raise ValueError("Check manually verified Italian examples")
    items = []
    for sector, url, digest, count in DOCUMENTS:
        response = requests.get(url, timeout=40)
        response.raise_for_status()
        if sha256(response.content).hexdigest() != digest:
            raise ValueError("Review new MASAF document for " + sector)
        items.extend(extract(response.content, sector, url, count))
    now = datetime.now(timezone.utc)
    records = list(select(items, now.date()))
    if not records or {r["reg"] for r in records}.intersection(r["reg"] for r in retained):
        raise ValueError("Empty or overlapping ministry list")
    credit = "MASAF · Italian olive oil and wine laboratory lists, 2026-09-23 · selected, adapted facts · CC BY 3.0 IT"
    previous = data.get("dataset", {})
    stamp = now.isoformat(timespec="seconds").replace("+00:00", "Z")
    if data["records"] == retained + records and previous.get("updatedAt") == "2026-09-23":
        stamp = previous["checkedAt"]
    data.update(
        extent="sample", records=retained + records,
        basis="Accredia restricts database reuse. Only two independently identified laboratory listings were checked individually. The additional directory facts come from two separate public MASAF publications under CC BY. No Accredia database import.",
        scope=f"Two metal tensile testing examples, revisions 27 and 15. {len(records)} additional ministry codes for olive oil or wine laboratories, with no method data. Selected unambiguous single-site entries with a future printed expiry at review. Check current status and any later revisions.",
        attribution="Accredia · two individual checks. " + credit,
        dataset={"title": "Laboratori vini e oli", "url": SOURCE, "updatedAt": "2026-09-23",
                 "attribution": credit, "license": "CC BY 3.0 IT", "terms": TERMS,
                 "licenseUrl": "https://creativecommons.org/licenses/by/3.0/it/",
                 "resources": [{"url": url, "sector": sector, "sha256": digest}
                               for sector, url, digest, _ in DOCUMENTS], "checkedAt": stamp})
    TARGET.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(data["scope"])


if __name__ == "__main__":
    main()
