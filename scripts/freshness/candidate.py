"""Independent Candidate List comparisons using public authority publications.

The data.europa.eu distribution status is informational. Reading a catalogue
entry is never accepted as evidence for a substance or a regulatory decision.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import sys

import svhc_edition as eu
import swiss_svhc as swiss

DATASET = 'candidate-list-of-substances-of-very-high-concern-for-authorisation'
METADATA = "https://data.europa.eu/api/hub/search/datasets/" + DATASET
EXPECTED = [(kind, ("https://echa.europa.eu/candidate-list-table",), ()) for kind in ("application/xml", "text/csv")]


def catalog(fetch):
    try:
        record = json.loads(fetch(METADATA))["result"]
        if (record["id"] != DATASET or record["catalog"]["id"] != "echa" or
                record["publisher"]["resource"] != "http://publications.europa.eu/resource/authority/corporate-body/ECHA"):
            raise ValueError("Wrong publisher")
        rows = sorted((d["media_type"], tuple(sorted(d["access_url"])), tuple(sorted(d.get("download_url") or [])))
                      for d in record["distributions"])
        if not rows:
            raise ValueError("Missing distributions")
        return "unchanged" if rows == EXPECTED else "changed"
    except Exception:
        return "unavailable"


def stamp():
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def binding():
    folder = Path(__file__).parent
    sha = lambda file: hashlib.sha256(file.read_bytes()).hexdigest()
    files = ("candidate.py", "svhc_edition.py", "swiss_svhc.py", "swiss-svhc-pins.json", "supplement.py")
    return {"snapshot": sha(swiss.SNAPSHOT), **{name: sha(folder / name) for name in files}}


def membership(fetch):
    def read(url):
        try:
            return fetch(url)
        except Exception as exc:
            part = {eu.FOCUS:"French REACH service",eu.ANNEX:"French annex",eu.NEWS:"Norway 2026",
                    eu.NEWS_2025:"Norway 2025"}[url]
            raise OSError(part + " unavailable (" + type(exc).__name__ + ")") from exc
    try:
        return eu.edition(swiss.SNAPSHOT.read_bytes(), read)
    except OSError as exc:
        return "unverified", str(exc) if "unavailable (" in str(exc) else "Cannot read the snapshot."
    except Exception as exc:
        return "unverified", "Review the REACH publication format or snapshot (" + type(exc).__name__ + ")."


def compare_publications(fetch):
    start, pins = stamp(), binding()
    with ThreadPoolExecutor(max_workers=3) as pool:
        routes = pool.submit(catalog, fetch)
        second = pool.submit(swiss.check, fetch)
        identity, explanation = membership(fetch)
        other = second.result()
        route = routes.result()
    counts = other.get("counts", {})
    evidence = {"method":"authority_crosscheck", "startedAt":start, "inputs":pins,
                "directEchaTable":"unverified", "euCatalogue":route, "edition":identity,
                "swiss":other["result"], "coverage":counts,
                "publications":[eu.FOCUS, eu.ANNEX, eu.NEWS_2025, eu.NEWS, swiss.WORKBOOK_URL, swiss.REPORT_URL]}
    if identity == "changed" or other["result"] == "changed":
        status = "changed"
        note = explanation if identity == "changed" else other["note"]
    elif (identity == "edition_match" and other["result"] == "unchanged" and
          counts.get("identities") == counts.get("reasonsCompared") == 253 and pins == binding()):
        status = "unchanged"
        note = ("All 253 identities and the list edition of 4 Feb 2026 were checked against French and Norwegian "
                "publications, with a second identity and reasons comparison to Swiss publications. "
                "The direct ECHA table is unverified. ECHA's date prevails for benzo[a]pyrene. "
                "Swiss sources give additional reasons for 37 entries. Three decision links and two member lists differ. "
                "Consult ECHA CHEM for individual decisions.")
    else:
        status = "unverified"
        note = (explanation if identity != "edition_match" else "Membership corroborated.") + " " + other["note"]
    if route != "unchanged":
        note += " The EU distribution catalogue changed." if route == "changed" else " EU catalogue unavailable."
    at = stamp()
    out = {"result":status, "attemptedAt":at, "note":note, "comparison":evidence}
    if status != "unverified":
        out["checkedAt"] = at
    return out


if __name__ == "__main__":
    from supplement import fetch
    response = compare_publications(fetch)
    print(json.dumps(response, indent=2))
    sys.exit(0 if response["result"] == "unchanged" else 1)
