"""Official German federal legal portal. https://docs.rechtsinformationen.bund.de/v3/api-docs

Independent check for unavailable GII downloads. Reviewed against seven GII
sections, including the two annexes, their tables and all fifty footnotes.
"""
import hashlib
import json
import re
from datetime import datetime
from io import BytesIO
from urllib.parse import urlencode
from zipfile import ZipFile
from zoneinfo import ZoneInfo

from lxml import etree

API = "https://testphase.rechtsinformationen.bund.de/v1/legislation"
MAX_XML = 8 * 1024 * 1024
AKN = "{http://rechtsinformationen.bund.de/schema/norm/0.1}"


def edition(pin, fetch):
    day = datetime.now(ZoneInfo("Europe/Berlin")).date().isoformat()
    query = urlencode({"eli": pin["work"], "temporalCoverageFrom": day, "temporalCoverageTo": day})
    page = json.loads(fetch(API + "?" + query))
    if page["totalItems"] != 1 or len(page["member"]) != 1:
        raise ValueError("ambiguous RIS response")
    item = page["member"][0]["item"]
    if (item["exampleOfWork"]["legislationIdentifier"] != pin["work"]
            or item["abbreviation"] != pin["abbr"] or item["legislationLegalForce"] != "InForce"):
        raise ValueError("unconfirmed RIS decree or status")
    if item["legislationIdentifier"] != pin["edition"]:
        return None  # Another edition requires review even if the same wording is retained.
    urls = [x["contentUrl"] for x in item["encoding"] if x["encodingFormat"] == "application/zip"]
    if urls != ["/v1/legislation/" + pin["manifestation"] + ".zip"]:
        raise ValueError("unrecognised RIS publication")
    return fetch(API + "/" + pin["manifestation"] + ".zip")


def section_digest(raw, pin, section):
    annex = section.startswith("Anhang ")
    number = section.split()[1]
    filename = ("anlage-regelungstext-" + number if annex else "regelungstext-1") + ".xml"
    path = pin["manifestation"] + "/" + filename
    with ZipFile(BytesIO(raw)) as archive:
        if archive.namelist().count(path) != 1:
            raise ValueError("ambiguous RIS source document")
        with archive.open(path) as f:
            data = f.read(MAX_XML + 1)
    if len(data) > MAX_XML:
        raise ValueError("RIS document too large")
    doc = etree.fromstring(data, parser=etree.XMLParser(load_dtd=False, resolve_entities=False, no_network=True))
    uris = [u.get("value") for u in doc.iter(AKN + "FRBRuri")]
    if uris != ["https://www.ris.bund.de/" + key for key in (pin["work"], pin["edition"], path)]:
        raise ValueError("wrong RIS publication")
    if annex:
        parts = [doc[0].find(AKN + key) for key in ("preface", "mainBody")]
    else:
        parts = [article for article in doc.iter(AKN + "article") if article.get("eId") == "art-z" + number]
    if len(parts) != (2 if annex else 1) or any(t is None for t in parts):
        raise ValueError("missing RIS section")
    heading = " ".join(" ".join(parts[0].itertext()).split())
    if not re.match(re.escape(section) + r"(?:\s|\(|$)", heading):
        raise ValueError("RIS section heading mismatch")
    # Keep headings, table structure, all note text, links and markers.
    xml = b"".join(etree.tostring(t, method="c14n", with_comments=False) for t in parts)
    return hashlib.sha256(xml).hexdigest()


def compare(source, cache, fetch):
    """Compare a German supplement-pins XML source using a run-local cache."""
    pin = PINS[source["decree"]]
    key = API + "/" + pin["work"]
    if key not in cache:
        cache[key] = None
        raw = edition(pin, fetch)
        cache[key] = raw if raw is not None else "changed"
    raw = cache[key]
    if raw is None:
        raise ValueError("RIS source unavailable for this run")
    if raw == "changed":
        return "changed"
    expected = pin["sections"][source["section"]]
    digest = section_digest(raw, pin, source["section"])
    return "unchanged" if digest == expected else "changed"


PINS = {
    "BJNR217910004": {
        "abbr": "ArbStättV",
        "work": "eli/bund/bgbl-1/2004/s2179",
        "edition": "eli/bund/bgbl-1/2004/s2179/2024-03-27/1/deu",
        "manifestation": "eli/bund/bgbl-1/2004/s2179/2024-03-27/1/deu/2024-08-07",
        "sections": {
            "§ 4": "1184681bd0f828daf8c372af021cbf90b410ccbd6de9f9d7b8588bf04b1d6207"
        }
    },
    "BJNR004910015": {
        "abbr": "BetrSichV",
        "work": "eli/bund/bgbl-1/2015/s49",
        "edition": "eli/bund/bgbl-1/2015/s49/2025-12-18/1/deu",
        "manifestation": "eli/bund/bgbl-1/2015/s49/2025-12-18/1/deu/2025-12-22",
        "sections": {
            "§ 14": "a16d87809794020eb3aae9cba8736855a1e931754d47f5b6f024147a8f15a7bd",
            "§ 2": "b5325601dd0e53ab35146305d33c02dc714d3e3a2c0c09ceb6f1753db4b7ebfc",
            "§ 3": "c9148c5b7660729e6f15f430c57ef3e26d505fc387c38500cb2b7c548d0db549",
            "Anhang 2": "8fbe0b2410f2857d99f9f0a4bac78077136a210c08ff265765413a93278274e3",
            "Anhang 3": "05e8d147469f619fe8340cf56e8f71b714279fcc31d9ffd8a90c243afca4a5ea"
        }
    },
    "BJNR184110996": {
        "abbr": "PSA-BV",
        "work": "eli/bund/bgbl-1/1996/s1841",
        "edition": "eli/bund/bgbl-1/1996/s1841/2024-12-02/1/deu",
        "manifestation": "eli/bund/bgbl-1/1996/s1841/2024-12-02/1/deu/2025-01-27",
        "sections": {
            "§ 2": "f811dd545aea12255791293ff0b97fe583ccd754f8232f2d4aab9e3fb7399129"
        }
    }
}
