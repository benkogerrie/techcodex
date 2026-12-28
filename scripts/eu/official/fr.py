"""Refresh the ministry directory projection in fr.json without refetching Cofrac.

Run python3 scripts/eu/official/fr.py. Only the ministry's Organisme and Org
Cofrac fields survive each input row. Never save the input CSV or log a row.
Use --check-holders to check reviewed public-sector profiles, agency notices
and document editions separately (requests, beautifulsoup4). Follow no outgoing links.
"""
import csv
import hashlib
import json
import re
import sys
import time
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen


OUTPUT = Path(__file__).resolve().parents[3] / "data/eu/official/fr.json"
SLUG = "annuaire-des-diagnostiqueurs-immobiliers"
SOURCE = f"https://www.data.gouv.fr/datasets/{SLUG}"
RESOURCE = "7987214d-949e-4245-b005-5cc4e7a5df36"  # dernière mise à jour


def projection(stream):
    reader = csv.reader(stream, delimiter=";", strict=True)
    header = next(reader)
    if header.count("Organisme") != 1 or header.count("Org Cofrac") != 1:
        raise ValueError("Check ministry CSV headers")
    name_idx, reg_idx = header.index("Organisme"), header.index("Org Cofrac")
    bodies = {}
    for row in reader:
        if len(row) != len(header):
            raise ValueError("Unexpected ministry CSV column count")
        name, reg = row[name_idx].strip(), row[reg_idx].strip()
        if not re.fullmatch(r"4-[0-9]{4}", reg) or not name or any(c in name for c in "@\n\r"):
            raise ValueError("Review unexpected certification body fields")
        if bodies.setdefault(reg, name) != name:
            raise ValueError("Review conflicting names for a certification body")
    if not bodies:
        raise ValueError("Empty ministry directory")
    return bodies


def download():
    with urlopen(f"https://www.data.gouv.fr/api/1/datasets/{SLUG}/", timeout=60) as response:
        meta = json.load(response)
    if meta["id"] != "5bc5df57634f417a900a5ed0" or meta["license"] != "lov2":
        raise ValueError("Review data source or licence change")
    item = next(r for r in meta["resources"] if r["id"] == RESOURCE)
    if not item["url"].startswith(f"https://static.data.gouv.fr/resources/{SLUG}/"):
        raise ValueError("Unexpected ministry CSV source")
    digest = hashlib.new(item["checksum"]["type"], usedforsecurity=False)

    def lines(response):
        for line in response:
            digest.update(line)
            yield line.decode("utf-8-sig")

    with urlopen(item["url"], timeout=90) as response:
        bodies = projection(lines(response))
    if digest.hexdigest() != item["checksum"]["value"]:
        raise ValueError("Ministry CSV differs from its published checksum")
    stamp = item["last_modified"]
    credit = f'{meta["organization"]["name"]} · {meta["title"]} · {stamp[:10]} · Licence Ouverte 2.0'
    return bodies, {
        "title": meta["title"],
        "url": SOURCE,
        "updatedAt": stamp,
        "attribution": credit,
        "license": "Licence Ouverte 2.0",
        "resourceId": RESOURCE,
    }


# Public institutions publish their own registration identifiers. ASNR also
# publishes an independent table of organisations. Verify the ID and name in
# the same row for that source, never matching across the whole directory.
SISERI = "https://docs.siseri.asnr.fr/informations/accreditation-des-organismes"
GEORISQUES = "https://www.georisques.gouv.fr/webappReport/ws/installations/inspection/"
HOLDERS = {
    "www.labocea.fr": "Labocea",
    "www.inovalys.fr": "Inovalys",
    "www.labo-terana.fr": "Terana",
    "www.laboratoire-labeo.fr": "Labeo",
    "qualyse.fr": "Qualyse",
    "laboratoire.cd08.fr": "Ardennes",
    "www.agrivalys71.fr": "Agrivalys",
    "www.brgm.fr": "BRGM",
    "www.ineris.fr": "Ineris",
    "www.labopl.com": "Pyrenees",
    "laboratoire16.lacharente.fr": "Charente",
    "laboratoire.haute-garonne.fr": "Haute-Garonne",
    "www.anfr.fr": "ANFR",
    "www.laberca.org": "Laberca",
    "las.hautsdefrance.hub.inrae.fr": "LAS",
    "usrave.bordeaux-aquitaine.hub.inrae.fr": "USRAVE",
    "recover.paca.hub.inrae.fr": "Geomecanique",
    "www.gironde.fr": "Gironde",
    "www.vetagro-sup.fr": "LMAP",
    "recherche-expertise.asnr.fr": "ASNR",
    "lda01extranet.ain.fr": "LDA 01",
    "www.allier.fr": "BDQE",
    "laboratoire.haute-vienne.fr": "LDAR87",
    "lvd.departement06.fr": "LVD 06",
    "haute-marne.fr": "Haute-Marne",
    "www.pasdecalais.fr": "Pas-de-Calais",
    "www.univ-gustave-eiffel.fr": "Gustave Eiffel",
    "ul-propuls.fr": "CETELOR",
    "davar.gouv.nc": "LNC",
    "www.clermontmetropole.eu": "Clermont Auvergne Métropole",
}
DOCUMENT_HOSTS = {
    "www.cea.fr", "www.cstb.fr", "www.georisques.gouv.fr", "herault.fr", "www.isula.corsica",
}


def check_holders(records):
    import requests
    from bs4 import BeautifulSoup

    def folded(text):
        return unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()

    pages = {}
    for row in records:
        url = row["link"].split("#", 1)[0]
        parts = urlsplit(url)
        pdf = row["sourceKind"] in ("certificate", "document")
        allowed = DOCUMENT_HOSTS if row["sourceKind"] == "document" else HOLDERS
        listing = url == SISERI and row["sourceKind"] == "profile"
        if parts.scheme != "https" or (not listing and parts.netloc not in allowed):
            raise ValueError("Check source for " + row["reg"])
        if url not in pages:
            response = requests.get(url, allow_redirects=False, timeout=(12, 35))
            if response.status_code != 200:
                raise ValueError("Check holder page " + url)
            if pdf:
                if not response.content.startswith(b"%PDF"):
                    raise ValueError("Check published PDF " + url)
                pages[url] = hashlib.sha256(response.content).hexdigest()
            elif listing:
                page = BeautifulSoup(response.content, "html.parser")
                entries = {}
                for tr in page.select("table tr"):
                    cells = tr.select("td")
                    if len(cells) < 2:
                        continue
                    name = " ".join(cells[0].get_text(" ", strip=True).replace("\u200b", "").split())
                    for reg in re.findall(r"\b1-\d{4}\b", cells[-1].get_text(" ", strip=True)):
                        entries.setdefault(reg, set()).add(name)
                pages[url] = entries
            else:
                text = BeautifulSoup(response.content, "html.parser").get_text(" ", strip=True)
                if folded(HOLDERS[parts.netloc]) not in folded(text) or "cofrac" not in folded(text):
                    raise ValueError("Check holder identity " + url)
                pages[url] = set(re.findall(r"\b\d-\d{4}\b", text))
            time.sleep(1)
        if pdf:
            if pages[url] != row["documentHash"]:
                raise ValueError("Review changed document " + url)
        elif listing:
            if pages[url].get(row["reg"]) != {row["name"]}:
                raise ValueError("Review ASNR listing " + row["reg"])
        elif row["reg"] not in pages[url]:
            raise ValueError("Review holder identifier " + row["reg"])
    print(f"Checked {len(records)} registrations across {len(pages)} public-sector publications")


def main():
    data = json.loads(OUTPUT.read_text(encoding="utf-8"))
    holders = [r for r in data["records"] if r.get("sourceKind") in ("profile", "certificate", "document")]
    if any(r["rows"] for r in holders):
        raise ValueError("Review technical evidence separately from identification sources")
    if "--check-holders" in sys.argv:
        check_holders(holders)
        return
    bodies, dataset = download()
    retained = [r for r in data["records"] if r["link"] != SOURCE]
    if set(bodies).intersection(r["reg"] for r in retained):
        raise ValueError("Review overlap with manually checked references")
    if data.get("dataset", {}).get("updatedAt", "") > dataset["updatedAt"]:
        raise ValueError("Older ministry dataset than the current snapshot")
    old = data.get("dataset", {})
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    dataset["checkedAt"] = old.get("checkedAt", now) if old.get("updatedAt") == dataset["updatedAt"] else now
    data["basis"] = (
        "Individual checks of Cofrac documents. "
        "The ministry directory is published under Licence Ouverte 2.0. "
        "Only organisational identifiers and names are retained from it. "
        "Additional identifiers come from public institutions and a public university subsidiary, "
        "the ASNR SISERI listing and dated public reports. "
        "Géorisques publishes State data separately under Licence Ouverte 2.0. "
        "Neither licence extends to unrelated publications."
    )
    references = sum(bool(r["rows"]) for r in retained)
    identities = [r["category"] for r in retained if not r["rows"] and not r.get("sourceKind")]
    tests = identities.count("Testing laboratory · ISO/IEC 17025")
    proficiency = identities.count("Proficiency testing provider · ISO/IEC 17043")
    if tests + proficiency != len(identities):
        raise ValueError("Check the type of the reviewed Cofrac certificate")
    data["scope"] = (
        f"Selected metal tests from {references} laboratory annexes. "
        f"Additional Cofrac certificates identify {tests} testing registrations and "
        f"{proficiency} proficiency testing providers. "
        f"Public institutions and a university subsidiary identify {len(holders)} further registrations. "
        f'The ministry’s building diagnostics list of {dataset["updatedAt"][:10]} adds {len(bodies)} certification bodies. '
        "Certificate links alone establish no test methods. Check revisions and restrictions with Cofrac."
    )
    report_dates = sorted({r["publicationDate"] for r in holders if r["link"].startswith(GEORISQUES)})
    data["attribution"] = (
        "Cofrac · selected certificates and annexes. Public institutions · sources linked per registration. "
        "UL Propuls · CETELOR. ASNR · SISERI. Ministère de la Transition écologique · Géorisques · DREAL reports "
        + ", ".join(report_dates) + " · Licence Ouverte 2.0. " + dataset["attribution"])
    data["dataset"] = dataset
    data["records"] = retained + [
        {"reg": reg, "name": name, "kind": "register_entry", "city": "", "link": SOURCE, "rows": []}
        for reg, name in sorted(bodies.items())
    ]
    # Reviewed links are pinned to the original holder. Do not generate PDF guesses.
    prior = json.loads(OUTPUT.read_text(encoding="utf-8"))
    keep = {(r["reg"], r["name"]): r["officialLinks"] for r in prior["records"]
            if r["link"] == SOURCE and r.get("officialLinks")}
    for row in data["records"]:
        key = (row["reg"], row["name"])
        if row["link"] == SOURCE and key in keep:
            row["officialLinks"] = keep[key]
    text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    temporary = OUTPUT.with_suffix(".json.tmp")
    temporary.write_text(text, encoding="utf-8")
    temporary.replace(OUTPUT)
    print(f'{len(bodies)} certification bodies from {dataset["updatedAt"][:10]}, {len(retained)} other entries preserved')


if __name__ == "__main__":
    main()
