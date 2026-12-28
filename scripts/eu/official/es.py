"""Read the Junta de Andalucía's ENAC identifiers. Requires beautifulsoup4.

Retain the reviewed ministry and regional citations with their review dates.
Use --check-decisions to verify MITECO and --check-publications to recheck
the MAPA edition, Catalan and Madrid profiles and IMIDRA PDFs (pdftotext).
Use --check-regions for the additional regional registers and laboratory
pages only (read-only, requires requests, pdftotext and pdfinfo).
Do not retrieve ENAC material. Keep the two separate laboratory examples
and their original review date. The attribution must accompany derivatives.
"""
from collections import Counter
from datetime import datetime, timezone
from hashlib import sha256
import json
import subprocess
import sys
import time
from pathlib import Path
import re
from urllib.parse import urljoin, urlsplit
from urllib.request import urlopen

from bs4 import BeautifulSoup


TARGET = Path(__file__).resolve().parents[3] / "data/eu/official/es.json"
SOURCE = "https://www.juntadeandalucia.es/organismos/amaya/estructura/transparencia/informacion-institucional-organizativa/acreditacion-calidad.html"
TERMS = "https://www.juntadeandalucia.es/informacion/legal.html"
CREDIT = "Información obtenida del Portal de la Junta de Andalucía"
LARCA = "Laboratorio Andaluz de Referencia de la Calidad del Aire"
BODIES = {
    "54/EI448": ("Agencia de Medio Ambiente y Agua de Andalucía", "Inspection body"),
    "319/LE659": (LARCA, "Testing laboratory"),
    "319/LE1669": (LARCA, "Testing laboratory"),
    "164/LC10.118": (LARCA, "Calibration laboratory"),
    "119/LE296": ("Laboratorio de Control de la Calidad Ambiental de Andalucía", "Testing laboratory"),
}
ASPCAT = "https://salutpublica.gencat.cat/ca/ambits/proteccio/serveis-analitics/laboratoris-salut-publica/index.html"
ACA = "https://aca.gencat.cat/ca/laigua/seguiment-i-control/laboratori/"
MADRID = "https://www.comunidad.madrid/centros/laboratorio-regional-salud-publica"
IMIDRA = "https://www.comunidad.madrid/agricultura-ganaderia-medio-rural/servicios-agricultores-ganaderos"
PROFILES = {
    ASPCAT: {"162/LE578", "162/LE339", "162/LE340", "162/LE338", "227/LE1338"},
    ACA: {"940/LE2081", "940/LE1689"},
    MADRID: {"203/LE421"},
    IMIDRA: {"402/LE868", "402/LE2208", "402/LE2852", "402/LE2986"},
}
MAPA = "https://www.mapa.gob.es/es/alimentacion/temas/control-calidad/"
MAPA_EDITION = "1a86b816703d09a5b79b8b11e7b52e3a38c37109018b9846e2aef95425395db1"

# Only the cited editions were reviewed. Regional permissions are distinct
# from national accreditation. No method is inferred from either a listing
# or a regional authority's reference to a technical annex.
REGIONAL = {
    # publication: (official host, kind of evidence, number of identifiers)
    "la-a": ("www.gencat.cat", "decision", 7),
    "la-aig": ("www.gencat.cat", "decision", 16),
    "la-res": ("www.gencat.cat", "decision", 4),
    "lasac": ("agricultura.gencat.cat", "profile", 1),
    "lasvc": ("agricultura.gencat.cat", "profile", 1),
    "saysa": ("saysa.asturias.es", "document", 4),
    "lspast": ("saysa.asturias.es", "profile", 1),
    "lsav": ("www.asturias.es", "annex", 1),
    "granada": ("www.juntadeandalucia.es", "annex", 1),
    "san-gva": ("www.san.gva.es", "profile", 4),
    "goib-lsp": ("www.caib.es", "profile", 1),
    "goib-oca": ("www.caib.es", "decision", 6),
}


def check_regions(publications, rows):
    """Keep the original review dates. Fetch only authority-hosted sources."""
    counts = Counter(r["publication"] for r in rows)
    if (publications.keys() != REGIONAL.keys() or counts != {k: v[2] for k, v in REGIONAL.items()}
            or len({r["reg"] for r in rows}) != len(rows)):
        raise ValueError("Check regional publication coverage")
    cache = {}

    def require_host(url, host):
        parsed = urlsplit(url)
        if parsed.scheme != "https" or parsed.netloc != host or parsed.fragment:
            raise ValueError("Unexpected regional URL " + url)

    def fetch(url, host, digest=None):
        import requests
        require_host(url, host)
        if url not in cache:
            for attempt in range(3):
                time.sleep(1 + 3 * attempt)
                response = requests.get(url, timeout=(12, 45), allow_redirects=False)
                if response.status_code not in (502, 503, 504):
                    break
            if response.status_code != 200:
                raise ValueError(f"Check regional source ({response.status_code}) {url}")
            cache[url] = response.content
        raw = cache[url]
        if digest:
            if not raw.startswith(b"%PDF") or sha256(raw).hexdigest() != digest:
                raise ValueError("Review updated regional PDF " + url)
            return raw
        return BeautifulSoup(raw, "html.parser")

    def links(url, host):
        return {urljoin(url, a["href"]) for a in fetch(url, host).select("a[href]")}

    def listed_pdfs(publication, host):
        raw = fetch(publication["url"], host, publication["documentHash"])
        listing = subprocess.run(["pdfinfo", "-url", "-"], input=raw,
                                 stdout=subprocess.PIPE, check=True).stdout.decode()
        # Older lists still print http links. Only open verified HTTPS copies.
        return {u.replace("http://", "https://", 1) for u in re.findall(r"https?://\S+", listing)}

    listed = {}
    verify = "--check-regions" in sys.argv
    for row in rows:
        key, reg = row["publication"], row["reg"]
        pub, (host, kind, _) = publications[key], REGIONAL[key]
        url, _, anchor = row["link"].partition("#")
        require_host(pub["url"], host)
        require_host(url, host)
        if (row["sourceKind"] != kind or row["kind"] != "register_entry" or row["rows"] != []
                or not re.fullmatch(r"\d+/LE\d+", reg)
                or (kind != "decision" and url != pub["url"])
                or (kind in ("document", "annex") and row["documentHash"] != pub["documentHash"])
                or ("evidence" in row) != (key == "san-gva")):
            raise ValueError("Check regional identifier " + reg)
        if kind == "profile":
            if anchor:
                raise ValueError("Unexpected profile fragment " + reg)
            if verify:
                text = fetch(url, host).get_text(" ", strip=True)
                if reg not in re.findall(r"\b\d+/LE\d+\b", text):
                    raise ValueError("Review changed profile " + reg)
            if key != "san-gva":
                continue
            url, _, anchor = row["evidence"].partition("#")
            require_host(url, host)
            if verify and url not in links(pub["url"], host):
                raise ValueError("Review linked Conselleria annex " + reg)
        if (not re.fullmatch("page=[1-3]", anchor)
                or not re.fullmatch("[0-9a-f]{64}", row["documentHash"])
                or row["issuedAt"] > row["checkedAt"][:10]):
            raise ValueError("Check regional document " + reg)
        if not verify:
            continue
        if key not in listed:
            if key.startswith("la-"):
                listed[key] = listed_pdfs(pub, host)
                if "alternateEdition" in pub:
                    listed[key].update(listed_pdfs(pub["alternateEdition"], host))
            elif key == "goib-oca":
                # The public list uses archival links redirecting to /f/<id>.
                listed[key] = {m[1] for u in links(pub["url"], host)
                               if (m := re.search(r"[?&]id=(\d+)$", u))}
            elif key == "saysa":
                listed[key] = links(pub["publication"], host)
                if url not in listed[key]:
                    raise ValueError("Review Asturias publication")
        if key.startswith("la-") and url not in listed[key]:
            raise ValueError("Review Generalitat annex " + reg)
        if key == "goib-oca" and url.rsplit("/", 1)[-1] not in listed[key]:
            raise ValueError("Review Balearic decision " + reg)
        raw = fetch(url, host, row["documentHash"])
        page = anchor[-1]
        text = subprocess.run(["pdftotext", "-f", page, "-l", page, "-layout", "-", "-"],
                              input=raw, stdout=subprocess.PIPE, check=True).stdout.decode()
        if reg not in re.findall(r"\b\d+/LE\d+\b", text, re.ASCII):
            raise ValueError("Review registration on cited page " + reg)
    if verify:
        print(f"Checked {len(rows)} regional identifiers across {len(cache)} public sources")


def published_pdf(url, digest):
    with urlopen(url, timeout=45) as response:
        raw = response.read()
        if response.url != url or not raw.startswith(b"%PDF") or sha256(raw).hexdigest() != digest:
            raise ValueError("Check updated government PDF " + url)
    return subprocess.run(["pdftotext", "-layout", "-", "-"], input=raw,
                          stdout=subprocess.PIPE, check=True).stdout.decode().split("\f")


def check_publications(data, citations):
    """Recheck only previously reviewed entries. Never follow links to ENAC."""
    food = data["mapa"]
    if (food["publication"] != MAPA or not food["url"].startswith("https://www.mapa.gob.es/es/dam/") or
            food["documentHash"] != MAPA_EDITION or food["updatedAt"] != "2026-12-15"):
        raise ValueError("Review MAPA publication and terms")
    by_page = {p: set() for p in range(1, 8)}
    profiles = {r["url"]: r for r in data["regionalSources"]}
    if profiles.keys() != PROFILES.keys():
        raise ValueError("Check regional sources")
    by_reg = {r["reg"]: r for r in citations}
    for row in citations:
        reg, kind = row["reg"], row["sourceKind"]
        url, _, anchor = row["link"].partition("#")
        if not re.fullmatch(r"[0-9]+/LE[0-9]+", reg) or row["rows"]:
            raise ValueError("Check identifier-only reference " + reg)
        if kind == "decision" and url == food["url"] and re.fullmatch("page=[1-7]", anchor):
            by_page[int(anchor[-1])].add(reg)
        elif kind == "profile" and reg in PROFILES.get(url, set()):
            continue
        elif (kind == "annex" and reg in PROFILES[IMIDRA] and anchor == "page=1" and
              url.startswith("https://www.comunidad.madrid/docs/") and
              re.fullmatch("[0-9a-f]{64}", row["documentHash"])):
            continue
        else:
            raise ValueError("Unreviewed government source " + reg)
    regional = set().union(*PROFILES.values())
    if (not regional.issubset(by_reg) or len(by_reg) != len(citations) or
            sum(map(len, by_page.values())) != 64 or len(by_reg) != 64 + len(regional)):
        raise ValueError("Check reviewed designation and agency counts")
    if "--check-publications" not in sys.argv:
        return
    with urlopen(MAPA, timeout=45) as response:
        doc = BeautifulSoup(response.read(), "html.parser")
    if food["url"] not in {urljoin(MAPA, a["href"]) for a in doc.select("a[href]")}:
        raise ValueError("Check the latest MAPA edition")
    pages = published_pdf(food["url"], MAPA_EDITION)
    if "15/12/2026" not in pages[0]:
        raise ValueError("Check MAPA update date")
    for page, numbers in by_page.items():
        # Only complete numbers in the accreditation column. The Canary
        # certificate and annex disagree, so neither spelling is published.
        found = set(re.findall(r"\b\d+/LE\d+\b", pages[page-1]))
        if found - {"778/LE1648"} != numbers:
            raise ValueError(f"Check MAPA identifiers on page {page}")
    for url, numbers in PROFILES.items():
        with urlopen(url, timeout=45) as response:
            page = BeautifulSoup(response.read(), "html.parser")
        text = " ".join(page.get_text(" ", strip=True).split())
        ids = {x.replace(" ", "") for x in re.findall(r"\b\d+/LE\s*\d+\b", text)}
        if not numbers.issubset(ids):
            raise ValueError("Check regional identifiers " + url)
        updated = profiles[url]["updatedAt"]
        if url in (ASPCAT, ACA):
            if datetime.fromisoformat(updated).strftime("%d.%m.%Y") not in text:
                raise ValueError("Review updated Generalitat profile")
        else:
            modified = page.select_one('meta[property="article:modified_time"]')
            if not modified or modified["content"][:10] != updated:
                raise ValueError("Review updated Comunidad de Madrid profile")
        if url == IMIDRA:
            links = {urljoin(url, a["href"]) for a in page.select("a[href]")}
            for reg in numbers:
                row = by_reg[reg]
                if row["sourceKind"] != "annex":
                    continue
                pdf = row["link"].split("#")[0]
                if pdf not in links or reg not in published_pdf(pdf, row["documentHash"])[0]:
                    raise ValueError("Review IMIDRA document " + reg)


def listing():
    with urlopen(TERMS, timeout=30) as response:
        terms = BeautifulSoup(response.read(), "html.parser")
    if CREDIT not in terms.get_text(" ", strip=True) or not terms.select_one('a[href*="creativecommons.org/licenses/by/3.0/es/"]'):
        raise ValueError("Check Junta reuse notice")
    with urlopen(SOURCE, timeout=30) as response:
        page = BeautifulSoup(response.read(), "html.parser")
    annexes = {}
    for link in page.select("a[href]"):
        text = link.get_text(" ", strip=True)
        if not text.startswith("Anexo Técnico"):
            continue
        reg = re.search(r"\d+/(?:EI|LE|LC)[\d.]+", text)
        if not reg or reg[0] not in BODIES or reg[0] in annexes:
            raise ValueError("Review change to Junta registrations")
        reg = reg[0]
        name, category = BODIES[reg]
        evidence = urljoin(SOURCE, link["href"])
        if not evidence.startswith("https://www.juntadeandalucia.es/sites/default/files/") or not evidence.lower().endswith(".pdf"):
            raise ValueError("Unexpected document source")
        container = link.find_parent("li").find_parent("li")
        if name not in page.get_text(" ", strip=True) or (reg != "54/EI448" and
                not any(name in li.get_text(" ", strip=True) for li in container.find_parents("li") + [container])):
            raise ValueError("Review changed holder for " + reg)
        annexes[reg] = dict(reg=reg, name=name, category=category, city="", link=SOURCE,
                            evidence=evidence, kind="register_entry", rows=[])
    if annexes.keys() != BODIES.keys():
        raise ValueError("Incomplete Junta listing")
    return list(annexes.values())


def check_decisions(rows):
    checked = {}
    for row in rows:
        url = row["link"]
        if not re.fullmatch(r"https://sede\.miteco\.gob\.es/encolabora/mostrarDocumento\.action\?idDocumento=[A-Za-z0-9]+&mimeType=application/pdf#page=[1-6]", url):
            raise ValueError("Check decision URL " + url)
        digest = row["decisionSha256"]
        if not re.fullmatch("[0-9a-f]{64}", digest):
            raise ValueError("Invalid decision digest")
        pdf = url.split("#")[0]
        if "--check-decisions" in sys.argv and pdf not in checked:
            with urlopen(pdf, timeout=30) as response:
                checked[pdf] = sha256(response.read()).hexdigest()
        if checked.setdefault(pdf, digest) != digest:
            raise ValueError("Review updated MITECO decision " + pdf)


def main():
    data = json.loads(TARGET.read_text(encoding="utf-8"))
    regional = [r for r in data["records"] if r.get("publication")]
    check_regions(data["regionalPublications"], regional)
    if "--check-regions" in sys.argv:
        return
    decisions = [r for r in data["records"] if r.get("decisionSha256")]
    check_decisions(decisions)
    citations = [r for r in data["records"] if r.get("sourceKind") and not r.get("publication")]
    check_publications(data, citations)
    keep = [r for r in data["records"] if r["link"] != SOURCE and
            not r.get("decisionSha256") and not r.get("sourceKind")]
    if [r["reg"] for r in keep] != ["69/LE814", "98/LE258"]:
        raise ValueError("Check separately reviewed examples")
    items = listing()
    reviewed = {(r["reg"], r["name"], r["evidence"]): r["officialLinks"]
                for r in data["records"] if r["link"] == SOURCE and r.get("officialLinks")}
    for row in items:
        key = (row["reg"], row["name"], row["evidence"])
        if key in reviewed:
            row["officialLinks"] = reviewed[key]
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    data["basis"] = (
        "ENAC portal content is restricted. Two independently checked annexes are hosted by the laboratories. "
        "Five additional identifiers and organisation names come from the Junta’s own listing. "
        "CC BY 3.0 ES covers Junta text only. Retain its attribution in derivatives. "
        "MITECO water decisions, the MAPA food quality list, regional registers and public laboratory pages "
        "provide additional identifiers. Retain the source credits, publication dates and reuse terms. "
        "Third-party annexes are linked only. No endorsement."
    )
    data["scope"] = (
        "Two metal testing examples from annexes dated 6 October and 17 April 2026 respectively. "
        "Five additional Andalusian registrations have identifiers only. Several belong to one laboratory. "
        f"MITECO water decisions, 64 MAPA food quality designations and {12 + len(regional)} regional references "
        "identify laboratories without establishing their current accreditation. Some regional registers cite earlier annexes. "
        "Check current status, actual site and latest scope with ENAC."
    )
    data["attribution"] = "ENAC · selected annexes. " + CREDIT + " · CC BY 3.0 ES. " + (
        "Ministerio para la Transición Ecológica y el Reto Demográfico · Registro especial de ECAH · "
        + data["miteco"]["checkedAt"][:10] + ". " + data["mapa"]["attribution"] + ". "
        "Generalitat de Catalunya · ASPCAT 2025-11-25 and ACA 2026-02-02. "
        "Comunidad de Madrid · Salud Pública and IMIDRA · accessed " + data["regionalSources"][-1]["checkedAt"][:10]
        + ". Generalitat de Catalunya · OHEC 2026-06-30 and 2026-10-01, Agricultura. "
        "Origen de los datos: Administración del Principado de Asturias · CC BY 4.0. "
        "Govern de les Illes Balears · CC BY-SA. Generalitat Valenciana · Conselleria de Sanidad. "
        "Regional identifiers selected and normalised, accessed " + data["regionalPublications"]["lasac"]["checkedAt"][:10])
    data["dataset"] = dict(title="Certificación y acreditación", url=SOURCE, terms=TERMS,
                           license="CC BY 3.0 ES", licenseUrl="https://creativecommons.org/licenses/by/3.0/es/",
                           attribution=CREDIT, checkedAt=now)
    data["records"] = keep + items + decisions + citations + regional
    if len({r["reg"] for r in data["records"]}) != len(data["records"]):
        raise ValueError("Conflicting Spanish registrations")
    tmp = TARGET.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(TARGET)
    print(f"{len(items)} Junta registrations, {len(keep)} earlier examples, {len(decisions)} MITECO identifiers, "
          f"{len(citations)} food quality and regional references, {len(regional)} additional regional identifiers")


if __name__ == "__main__":
    main()
