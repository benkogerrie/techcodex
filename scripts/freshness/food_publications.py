"""Read-only comparison of EU food-law publication links in CELLAR.

The approved baseline contains incoming links in all languages, independent
of the reviewed text hashes. A new link requires editorial review. A link
disappearing from the catalogue does not establish repeal.
"""
import json
import re
import time
from http.client import HTTPException
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
PINS = ROOT / "src/lib/food/editions.json"
BASELINE = ROOT / "data/freshness/food-publications.json"
ENDPOINT = "https://publications.europa.eu/webapi/rdf/sparql"
CDM = "http://publications.europa.eu/ontology/cdm#"
RELATIONS = {
    "resource_legal_amends_resource_legal": "amendedBy",
    "resource_legal_corrects_resource_legal": "correctedBy",
    "resource_legal_repeals_resource_legal": "repealedBy",
    "resource_legal_implicitly_repeals_resource_legal": "implicitlyRepealedBy",
    "resource_legal_does_replacement_of_resource_legal": "replacedBy",
    "resource_legal_does_deletion_of_resource_legal": "deletedBy",
    "act_consolidated_based_on_resource_legal": "consolidatedAs",
    "act_consolidated_consolidates_resource_legal": "incorporatedIn",
}
ROW_LIMIT = 2000
BYTE_LIMIT = 2_000_000


def monitored():
    # Include amending acts in their own right. An amendment can itself
    # receive a correction after the original act's consolidation date.
    ids = {key.split(":", 1)[1] for key in json.loads(PINS.read_text(encoding="utf-8"))
           if re.fullmatch(r"(EN|NL):3\d{4}[LR]\d{4}", key)}
    if not ids:
        raise ValueError("No EU food acts")
    return sorted(ids)


def fetch(acts, forward=False):
    values = " ".join(f'"{item}"^^xsd:string' for item in acts)
    predicates = " ".join("cdm:" + p for p in RELATIONS)
    # The second branch establishes that every requested act exists, even
    # when it has no incoming links yet. Avoid OPTIONAL over the whole join.
    query = f"""PREFIX cdm: <{CDM}>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT DISTINCT ?base ?p ?celex WHERE {{
  VALUES ?base {{ {values} }}
  ?w cdm:resource_legal_id_celex ?base .
  {{
    VALUES ?p {{ {predicates} }}
    ?c ?p ?w .
    ?c cdm:resource_legal_id_celex ?celex .
  }} UNION {{ ?w cdm:resource_legal_id_celex ?base }}
}} ORDER BY ?base ?celex LIMIT {ROW_LIMIT}"""
    if forward:
        # Some catalogue replicas omit a relation when queried in reverse.
        # Look up missing CELEX IDs directly, without constraining the target.
        query = f"""PREFIX cdm: <{CDM}>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
SELECT DISTINCT ?base ?p ?celex WHERE {{
  VALUES ?celex {{ {values} }}
  ?c cdm:resource_legal_id_celex ?celex .
  VALUES ?p {{ {predicates} }}
  ?c ?p ?w .
  ?w cdm:resource_legal_id_celex ?base .
}} LIMIT {ROW_LIMIT}"""
    mime = "application/sparql-results+json"
    url = ENDPOINT + "?" + urlencode({"query": query, "format": mime})
    req = Request(url, headers={"Accept": mime, "User-Agent": "TechCodex-source-check/0.2 (+https://techcodex.org)"})
    deadline = time.monotonic() + 35
    data = bytearray()
    with urlopen(req, timeout=20) as response:
        if response.status != 200 or response.headers.get("X-SQL-State") or response.headers.get("X-SQL-Message"):
            raise ValueError("Incomplete CELLAR response")
        while chunk := response.read1(65536):
            if time.monotonic() > deadline or len(data) + len(chunk) > BYTE_LIMIT:
                raise ValueError("CELLAR response exceeds time or byte limit")
            data.extend(chunk)
    return json.loads(data)


def parse(payload, acts, forward=()):
    rows = payload["results"]["bindings"]
    if not isinstance(rows, list) or (not rows and not forward) or len(rows) >= ROW_LIMIT:
        raise ValueError("Empty or truncated CELLAR result")
    seen = set()
    links = set()
    for row in rows:
        base = row["base"]["value"]
        if forward:
            if row["celex"]["value"] not in forward:
                raise ValueError("Unexpected CELEX in forward result")
            if base not in acts:
                continue
        if base not in acts:
            raise ValueError("Unexpected base act")
        if set(row) == {"base"}:
            seen.add(base)
            continue
        p = row["p"]["value"]
        other = row["celex"]["value"]
        if not p.startswith(CDM) or not re.fullmatch(r"[0-9][A-Z0-9()/_.-]{4,80}", other):
            raise ValueError("Invalid CELLAR publication link")
        links.add((base, RELATIONS[p[len(CDM):]], other))
    if not forward and (seen != set(acts) or not links):
        raise ValueError("Missing CELLAR base acts or relations")
    return links


def compare(acts, expected, actual):
    added, missing = sorted(actual - expected), sorted(expected - actual)
    detail = f"CELLAR returned {len(actual)} publication links for {len(acts)} EU food acts."
    for label, rows in (("New", added), ("Missing", missing)):
        if rows:
            detail += f" {label} ({len(rows)}) " + ", ".join(" ".join(row) for row in rows[:4]) + "."
    return {"result": "changed" if added or missing else "unchanged",
            "detail": detail[:600], "added": added, "missing": missing}


def check_publications():
    try:
        acts = monitored()
        baseline = json.loads(BASELINE.read_text(encoding="utf-8"))
        if sorted(baseline) != acts:
            raise ValueError("Reviewed CELLAR baseline and pinned food acts differ")
        expected = {(act, relation, other) for act, pairs in baseline.items()
                    for relation, ids in pairs.items() for other in ids}
        if not expected or any(relation not in RELATIONS.values() or
                               not re.fullmatch(r"[0-9][A-Z0-9()/_.-]{4,80}", other)
                               for _, relation, other in expected):
            raise ValueError("Invalid publication baseline")
        actual = parse(fetch(acts), acts)
        missing = sorted({other for _, _, other in expected - actual})
        if 0 < len(missing) <= 20:
            actual.update(parse(fetch(missing, forward=True), acts, forward=missing))
        return compare(acts, expected, actual)
    except (OSError, HTTPException, ValueError, KeyError, TypeError, AttributeError) as exc:
        return {"result": "unverified", "detail": f"CELLAR publication check failed ({type(exc).__name__}) {str(exc)[:160]}"}


if __name__ == "__main__":
    print(json.dumps(check_publications()))
