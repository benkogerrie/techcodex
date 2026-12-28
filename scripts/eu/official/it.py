"""Reproduce selected ministry, regional and agency site references.
Requires requests, BeautifulSoup and pdftotext. Never request the Accredia database.
Review new editions of the issuing bodies' documents before updating pins.
"""
from collections import defaultdict
from datetime import date, datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess

import requests
from bs4 import BeautifulSoup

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


# The original ministry import groups by numeric code. Explicitly review the
# 5-digit, lettered cases formerly omitted for near-duplicates and line wraps.
MASAF_SITES = {
    # code and site, sector, short holder where needed, locality, expiry
    ("00061", "A"): ("Olive oil", None, "Ravenna", "2029-10-09"),
    ("00061", "B"): ("Olive oil", None, "Siracusa", "2029-10-09"),
    ("00293", "A"): ("Wine", None, "Nizza Monferrato", "2029-05-01"),
    # The wine listing has a different, past expiry and is excluded here.
    ("00295", "A"): ("Olive oil", None, "Foggia", "2029-10-09"),
    ("00352", "A"): ("Wine", None, "Conegliano", "2030-07-09"),
    ("00354", "A"): ("Wine", "Laboratorio enochimico ex allievi scuola enologica Conegliano Società Cooperativa", "Refrontolo", "2030-07-09"),
    ("00485", "A"): ("Olive oil", None, "Fermo", "2028-12-12"),
    ("00495", "A"): ("Olive oil", "Agenzia delle Dogane e dei Monopoli", "Bari", "2028-04-21"),
    ("00495", "C"): ("Olive oil", "Agenzia delle Dogane e dei Monopoli", "Cagliari", "2028-04-21"),
    ("00541", "A"): ("Wine", None, "Erbusco", "2029-12-11"),
    ("00541", "B"): ("Wine", None, "Torrazza Coste", "2029-12-11"),
    ("00678", "A"): ("Wine", None, "Rizziconi", "2028-10-03"),
    ("00750", "A"): ("Olive oil", None, "Locorotondo", "2029-10-09"),
}


def reviewed_sites(items, as_of):
    for (reg, site), (sector, label, city, expires) in MASAF_SITES.items():
        end = date.fromisoformat(expires)
        if end <= as_of:
            continue
        row, = [r for r in items if r[:2] == (reg, site) and r[5] == sector]
        if (row[3] and row[3] != city) or (row[4] and row[4] != end):
            raise ValueError("Check reviewed MASAF site " + reg)
        yield dict(reg=reg, siteCode=site, name=label or row[2], city=city, link=SOURCE,
                   evidence=row[6], category=f"{sector} · site {site} · MASAF list 2026-09-23",
                   status=f"MASAF lists expiry {expires}. Check current status.", rows=[])


PIEMONTE = "https://www.regione.piemonte.it/web/media/21946/download"
PIEMONTE_HASH = "8e96e6644c330cb50fb4ada81e3049b9c5e1652ddde04197b9d5f49b29b28fb6"
MASAF_ORGANIC = "https://www.masaf.gov.it/flex/cm/pages/ServeAttachment.php/L/IT/D/1%252F9%252F9%252FD.f5e23a69c340b1fe5c68/P/BLOB%3AID%3D21391/E/pdf?mode=download"
MASAF_ORGANIC_HASH = "cc80bdb2327551b94e488fa6ac0cc42671b91a473ce47dd9039c9732ed84ec6d"
# Region decision DD 874, 18 December 2026. Preserve only explicitly lettered
# site numbers. A registration number alone cannot establish a particular site.
REGIONAL_SITES = {
    ("00179", "A"): (4, "Laemmegroup S.r.l.", "Moncalieri"),
    ("00113", "G"): (4, "Lifeanalytics S.r.l.", "Tortona"),
    ("00495", "N"): (5, "Agenzia delle Dogane e dei Monopoli", "Torino"),
    ("00597", "A"): (5, "ALS Italia S.r.l.", "Moncalieri"),
    ("00278", "A"): (5, "SMAT SpA", "Torino"),
    ("01576", "A"): (5, "Inlab Solutions Srl", "Moretta"),
    ("01576", "B"): (5, "Inlab Solutions Srl", "Moretta"),
    ("00090", "H"): (5, "Chelab S.r.l.", "Volpiano"),
}


def regional_sites(raw, stamp):
    if sha256(raw).hexdigest() != PIEMONTE_HASH:
        raise ValueError("Review updated Piemonte decision")
    pages = subprocess.run(["pdftotext", "-raw", "-", "-"], input=raw,
                           stdout=subprocess.PIPE, check=True).stdout.decode("utf-8").split("\f")
    for (reg, site), (page, name, city) in REGIONAL_SITES.items():
        if not re.search(r"\b" + reg + site + r"\s+\d+\s+\d{2}/\d{2}/\d{4}", pages[page-1]):
            raise ValueError("Check DD 874 site " + reg)
        record = dict(reg=reg, siteCode=site, name=name, city=city,
                      link=f"{PIEMONTE}#page={page}", checkedAt=stamp,
                      category=f"Food and feed self-control · site {site} · Piemonte DD 874/2026",
                      status="Regional list dated 14 December 2026. Confirm current accreditation and scope separately.",
                      rows=[])
        if (reg, site) == ("00179", "A"):
            # Separate organic control scheme. No transfer of status or expiry.
            organic = pdf_pages(publisher(MASAF_ORGANIC), MASAF_ORGANIC_HASH)[2]
            if not re.search(r"Laemmegroup Srl.*Moncalieri.*00179/13\s+17/12/2026", organic):
                raise ValueError("Check MASAF organic laboratory list dated 15 December 2026")
            record.update(evidence=MASAF_ORGANIC + "#page=3",
                          status="Piemonte list dated 14 December 2026. The separate MASAF organic list "
                                 "prints expiry 17 December 2026 for 00179/13. Current accreditation "
                                 "and scope remain unconfirmed.")
        yield record


# Reviewed copies of individual certificates hosted by public agencies. Pin
# each revision and verify both pages. No unlettered sample reception points.
PUBLIC_CERTIFICATES = [
    ("00132", "Istituto Zooprofilattico Sperimentale della Lombardia e dell’Emilia Romagna", "08", 17,
     "https://www.izsler.it/wp-content/uploads/sites/2/2025/05/CERTIFICATO-DI-ACCREDITAMENTO.pdf",
     "048bd932e09bc91befc14bb31917c5106bc01a1fba1511417d720baa55ca7f1e"),
    ("00139", "Istituto Zooprofilattico Sperimentale delle Venezie", "11", 11,
     "https://www.izsvenezie.it/documenti/servizi/qualita-accreditamento/certificato-ISO-00139.pdf",
     "482cb5df70c8499c6d07c8045df598e017fa7bc6dd6e364ffc3a7de4134ff340"),
    ("00203", "Arpae Emilia-Romagna", "12", 10,
     "https://www.arpae.it/it/arpae/qualita/certificato-arpae_17025-2025.pdf",
     "1b953825b71bd21a3a5400608f4c806b911694926f9e677a2d32dfa6dcc56b15"),
    ("00211", "Istituto Zooprofilattico Sperimentale della Sardegna", "08", 6,
     "https://www.izs-sardegna.it/Certificato%20di%20Accreditamento%202025-2027.pdf",
     "cfe23d989ef284ff710b29f9cec2fd2604fffcbccc1299faffdbb567853a9162"),
    ("00265", "Istituto Zooprofilattico Sperimentale della Puglia e della Basilicata", "05", 7,
     "https://portale.izspb.it/wp-content/uploads/2026/12/Certificato-di-accreditamento-Accredia-IZSPB.pdf",
     "2cf80d997fda7703923f16573d08df49191d6ee122585d435914d579db50d3f1"),
    ("00464", "ARPA Lazio", "09", 6,
     "https://www.arpalazio.it/documents/20124/479791/Certficato+ISO+17025.pdf",
     "6ceadb0680d791eca5556a9641ac96d460ffcba2adcf4fb20953ed000cc62c27"),
    ("00665", "ARPAV Veneto", "13", 4,
     "https://www.arpa.veneto.it/servizi/qualita/file-e-allegati/certificato-di-accreditamento_rev13_20250625.pdf/@@download/file",
     "e5ba0dbe41e484508576a71601293ec1507944651f50a5cba352b534f887d708"),
    ("00811", "ARPAC Campania", "12", 6,
     "https://www.arpacampania.it/documents/20182/d38deebe-9472-6ad6-c925-387643e8fea6?_jsfBridgeRedirect=true&download=true",
     "e48eb6e0b687ed3f75e95e9be30e3bbcc18e003b75489ebcb19efe7243abfa30"),
    ("00930", "ARPA Friuli Venezia Giulia", "09", 3,
     "https://www.arpa.fvg.it/documents/5007/706793.pdf",
     "d44a829a336d835268548cad25b3a31c6db30eebcfb6f603d8d545b1500576dd"),
]
TOSCANA = "https://www.regione.toscana.it/documents/d/guest/elenco-regionale-dei-laboratori-luglio-2025-1-pdf"
TOSCANA_HASH = "6352a63c8a50951b5b4fefa145cd517968709941dbb4ba7aedf20ea67876909c"
ARPAS = "https://www.sardegnaambiente.it/documenti/21_393_20251008150653.pdf"
ARPAS_HASH = "78ae4fb65b09cb455fdaa36a383e2f4104f3fa6c39a9cd831f7cafdcf00d10e8"
ARPAT = "https://www.arpat.toscana.it/sistema-di-gestione-per-la-qualita/accreditamento-dei-laboratori-iso-iec-17025/"
ARPAM = "https://www.arpa.marche.it/qualita2/significato-dellaccreditamento"
APPA = "https://www.appa.provincia.tn.it/Documenti-e-dati/Documenti-tecnici-di-supporto/Documenti-Settore-Laboratorio"
LATIF = "https://www.provincia.tn.it/content/download/79467/5935899/file/Elenco_prove_accreditate_LATIF_(1).pdf"
LATIF_HASH = "cee4369c082655ace388e730e530f6dea71d754929c82f556c6610b3ff2d94ec"
TRENTINO_CREDIT = ("APPA Trento · adapted profile facts · CC BY 3.0 IT. "
                   "Provincia autonoma di Trento · LA.T.I.F. annex reference.")


def publisher(url):
    response = requests.get(url, timeout=40, allow_redirects=False)
    if response.status_code != 200:
        raise ValueError(f"Check publisher {url} ({response.status_code})")
    return response.content


def pdf_pages(raw, digest):
    if not raw.startswith(b"%PDF") or sha256(raw).hexdigest() != digest:
        raise ValueError("Check updated agency publication")
    return subprocess.run(["pdftotext", "-layout", "-", "-"], input=raw,
                          stdout=subprocess.PIPE, check=True).stdout.decode("utf-8").strip().split("\f")


def public_site(reg, site, name, city, url, kind, description, status, stamp):
    return dict(reg=reg, siteCode=site, name=name, city=city, link=url,
                sourceKind=kind, checkedAt=stamp, category=f"{description} · site {site}",
                status=status + " Verify current accreditation and scope separately.", rows=[])


def certificate_sites(raw, entry, now, stamp):
    reg, name, revision, count, url, digest = entry
    front, branches = pdf_pages(raw, digest)
    title = f"{reg} Testing REV. {revision}"
    if any(title not in " ".join(page.split()) for page in (front, branches)):
        raise ValueError("Check agency certificate number or revision " + reg)
    dates = re.search(r"Expiring date\s+(\d\d-\d\d-\d{4})\s+(\d\d-\d\d-\d{4})\s+(\d\d-\d\d-\d{4})", front)
    if not dates or "Sedi operative/Branch Offices:" not in branches:
        raise ValueError("Check agency certificate layout " + reg)
    issued, revised, expiry = [datetime.strptime(s, "%d-%m-%Y").date() for s in dates.groups()]
    if not issued <= revised <= now < expiry:
        return
    offices = re.findall(r"- Sede ([A-Z]):[^\n]+?\d{5}[ \t]+(.+?)[ \t]+[A-Z]{2}[ \t]*$", branches, re.M)
    if len(offices) != count or len({site for site, _ in offices}) != count:
        raise ValueError("Check agency certificate branches " + reg)
    for site, city in sorted(offices):
        yield public_site(reg, site, name, city, url + "#page=2", "certificate",
                          f"Testing · certificate rev. {revision}",
                          f"Holder copy revised {revised}, printed expiry {expiry}.", stamp)


def trentino_sites(stamp):
    # APPA prints its site-specific lookup as plain text alongside the link.
    # Match the published identifier and letter without requesting that URL.
    profile = BeautifulSoup(publisher(APPA), "html.parser")
    text = " ".join(profile.stripped_strings)
    if ("Documenti Settore Laboratorio" not in text or "21 Settembre 2026" not in text or
            "numeroaccr=00799&classification=A&" not in text):
        raise ValueError("Check APPA Trento laboratory profile")
    yield public_site("00799", "A", "APPA Trento · Settore Laboratorio", "", APPA, "profile",
                      "Provincial environmental laboratory",
                      "APPA published this site lookup on its profile updated 2026-09-21.", stamp)

    first = " ".join(pdf_pages(publisher(LATIF), LATIF_HASH)[0].split())
    if ("n. 02310 rev. 0 del 17/09/2025" not in first or "Sede A pag. 1 di 2" not in first or
            "Laboratorio Tecnologico Impianti a Fune" not in first or "Ravina di Trento TN" not in first):
        raise ValueError("Check LA.T.I.F. annex")
    yield public_site("02310", "A", "Laboratorio Tecnologico Impianti a Fune (LA.T.I.F.)",
                      "Ravina di Trento", LATIF + "#page=1", "annex", "Cableway laboratory",
                      "The provincial annex identifies site A for certificate rev. 0 dated 2025-09-17.", stamp)


def agency_sites(stamp, now):
    for entry in PUBLIC_CERTIFICATES:
        yield from certificate_sites(publisher(entry[-2]), entry, now, stamp)

    # The filename predates the date on page 1. Row 013 gives both sites.
    # Site A already has a MASAF reference, so retain that entry.
    first = " ".join(pdf_pages(publisher(TOSCANA), TOSCANA_HASH)[0].split())
    if ("Aggiornamento al 30/09/2026" not in first or
            not re.search(r"013 PH S\.r\.L\. ACCREDIA 00069 definitiva Sede B\): VIA BRAMANTE 10/12-50028 BARBERINO TAVARNELLE", first)):
        raise ValueError("Check Regione Toscana food laboratory list")
    yield public_site("00069", "B", "pH Srl", "Barberino Tavarnelle", TOSCANA + "#page=1", "decision",
                      "Food self-control · Regione Toscana row 013", "Regional list updated 2026-09-30.", stamp)

    # Page 2 lists localities, page 3 explicitly ties these sites to 01235.
    _, locations, statement = pdf_pages(publisher(ARPAS), ARPAS_HASH)
    if "01235" not in statement:
        raise ValueError("Check ARPAS registration")
    for site, city in zip("ABCDEF", ("Cagliari", "Cagliari", "Cagliari", "Sassari", "Portoscuso", "Cagliari")):
        if (not re.search(f"sede {site}[^;]*?{city}", locations) or
                f"certificato accreditamento sede {site}" not in statement):
            raise ValueError("Check ARPAS site " + site)
        yield public_site("01235", site, "ARPAS Sardegna", city, ARPAS + "#page=3", "document",
                          "ARPAS multi-site laboratory", "Agency statement dated 2025-10-08, pages 2–3.", stamp)

    # HTML page chrome changes frequently. Verify the actual publication
    # text and every pairing of letter, locality and registration instead.
    profiles = [
        ("00212", "ARPAT Toscana", ARPAT, "numero 00212", "{city} (sede {site})",
         ("Firenze", "Livorno", "Pisa", "Siena", "Arezzo")),
        ("00245", "ARPAM Marche", ARPAM, "Multisito ARPAM: n. 00245", "00245 {site} Sede di {city}",
         ("Macerata", "Ancona", "Pesaro", "Ascoli Piceno")),
    ]
    for reg, name, url, identifier, template, cities in profiles:
        page = " ".join(BeautifulSoup(publisher(url), "html.parser").stripped_strings)
        for site, city in zip("ABCDE", cities):
            if identifier not in page or template.format(site=site, city=city) not in page:
                raise ValueError("Check agency site " + reg + site)
            yield public_site(reg, site, name, city, url, "profile",
                              "Regional environmental laboratory", "Site identified on agency page.", stamp)
    yield from trentino_sites(stamp)


def main():
    data = json.loads(TARGET.read_text(encoding="utf-8"))
    retained = [r for r in data["records"] if r["link"] != SOURCE and
                not r["link"].startswith(PIEMONTE + "#page=") and not r.get("sourceKind")]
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
    records.extend(reviewed_sites(items, now.date()))
    if len(records) != len({(r["reg"],r["siteCode"]) for r in records}):
        raise ValueError("Duplicate MASAF site")
    if not records or {r["reg"] for r in records}.intersection(r["reg"] for r in retained):
        raise ValueError("Empty or overlapping ministry list")
    credit = "MASAF · Italian olive oil and wine laboratory lists, 2026-09-23 · selected, adapted facts · CC BY 3.0 IT"
    previous = data.get("dataset", {})
    stamp = now.isoformat(timespec="seconds").replace("+00:00", "Z")
    region = requests.get(PIEMONTE, timeout=40)
    region.raise_for_status()
    regional_stamp = data.get("piemonte", {}).get("checkedAt", stamp)
    regional = list(regional_sites(region.content, regional_stamp))
    if [r for r in data["records"] if r["link"] == SOURCE] == records and previous.get("updatedAt") == "2026-09-23":
        stamp = previous["checkedAt"]
    reviewed = now.isoformat(timespec="seconds").replace("+00:00", "Z")
    previous_sites = [r for r in data["records"] if r.get("sourceKind")]
    sites = list(agency_sites(reviewed, now.date()))
    if [dict(r, checkedAt=reviewed) for r in previous_sites] == sites:
        sites = previous_sites
    combined = retained + records + regional + sites
    if len(combined) != len({(r["reg"], r.get("siteCode", "A")) for r in combined}):
        raise ValueError("Check duplicate Italian site")
    copies = sum(r["sourceKind"] == "certificate" for r in sites)
    data.update(
        extent="sample", records=combined,
        basis="Accredia restricts database reuse. Two laboratory listings were checked individually. Other references use MASAF lists under CC BY, regional publications and certificates published by public bodies themselves. Only site identification facts and links are included from agency sources. No Accredia database import or general reuse licence is assumed.",
        scope=f"Two metal tensile testing examples, revisions 27 and 15. {len(records)} MASAF oil or wine sites and {len(regional)} Piemonte food or feed sites. {copies} further references from holder-published certificates with future printed expiry dates and {len(sites)-copies} from other regional sources. No methods inferred. These number and site pairs include earlier identifiers. A location can have more than one number. Verify current status and any later revisions.",
        attribution="Accredia · two individual checks. " + credit + ". MASAF · organic controls 2026-12-15. Regione Piemonte · DD 874/2026. Regione Toscana, ARPAT, ARPAM, ARPAS and public certificate holders identified per site. " + TRENTINO_CREDIT,
        piemonte={"url": PIEMONTE, "sha256": PIEMONTE_HASH, "checkedAt": regional_stamp,
                  "title": "Regione Piemonte · DD 874/A1409D/2026", "updatedAt": "2026-12-18"},
        dataset={"title": "Laboratori vini e oli", "url": SOURCE, "updatedAt": "2026-09-23",
                 "attribution": credit, "license": "CC BY 3.0 IT", "terms": TERMS,
                 "licenseUrl": "https://creativecommons.org/licenses/by/3.0/it/",
                 "resources": [{"url": url, "sector": sector, "sha256": digest}
                               for sector, url, digest, _ in DOCUMENTS], "checkedAt": stamp})
    TARGET.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(data["scope"])


if __name__ == "__main__":
    main()
