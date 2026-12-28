"""Read the Junta de Andalucía's ENAC identifiers. Requires beautifulsoup4.

Do not retrieve ENAC material. Keep the two separate laboratory examples
and their original review date. The attribution must accompany derivatives.
"""
from datetime import datetime, timezone
import json
from pathlib import Path
import re
from urllib.parse import urljoin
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


def main():
    data = json.loads(TARGET.read_text(encoding="utf-8"))
    keep = [r for r in data["records"] if r["link"] != SOURCE]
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
        "Third-party annexes are linked only. No endorsement."
    )
    data["scope"] = (
        "Two metal testing examples from annexes dated 6 October and 17 April 2026 respectively. "
        "Five additional Andalusian registrations have identifiers only. Several belong to one laboratory. "
        "Check current status, actual site and latest scope with ENAC."
    )
    data["attribution"] = "ENAC · selected annexes. " + CREDIT + " · CC BY 3.0 ES"
    data["dataset"] = dict(title="Certificación y acreditación", url=SOURCE, terms=TERMS,
                           license="CC BY 3.0 ES", licenseUrl="https://creativecommons.org/licenses/by/3.0/es/",
                           attribution=CREDIT, checkedAt=now)
    data["records"] = keep + items
    tmp = TARGET.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(TARGET)
    print(f"{len(items)} Junta registrations, {len(keep)} earlier examples retained")


if __name__ == "__main__":
    main()
