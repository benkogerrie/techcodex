"""Reconcile a frozen first-party link review against the dated public manifest.

Usage: python -B scripts/eu/link-review/validate.py path/to/source-links.json
Use the original manifest generated from the revision in review/report.json.
No network requests. Checks association, outcomes and counts, not PDF contents.
"""
from pathlib import Path
import base64
import collections
import hashlib
import json
import sys

ROOT = Path(__file__).resolve().parents[3]
REVIEW = ROOT / "data/eu/review"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def key(link, date):
    parts = [link["country"], link["reg"], link["kind"], link["url"].split("#")[0], date]
    data = json.dumps(parts, ensure_ascii=False, separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(hashlib.sha256(data).digest()).decode()[:22]


def reconcile(manifest, review=REVIEW):
    report = read(review / "report.json")
    baseline = report["baseline"]
    if hashlib.sha256(manifest.read_bytes()).hexdigest() != baseline["fileSHA256"]:
        raise ValueError("Check original manifest and release revision")
    decisions = {}
    for part in ["de", "other"]:
        for row in read(review / (part + ".json")):
            if row[1:] in decisions or row[0] not in report["legend"]:
                raise ValueError("Duplicate or unknown review")
            decisions[row[1:]] = row[0]
    by_country = collections.defaultdict(collections.Counter)
    targets = set()
    for entry in read(manifest)["links"]:
        url = entry["url"].split("#")[0]
        if url in targets:
            raise ValueError("Repeated target in baseline")
        targets.add(url)
        original = key(entry, entry["checkedAt"])
        stamp = report.get("rechecked", {}).get(original, report.get("countryDates", {}).get(entry["country"], entry["checkedAt"]))
        decision = decisions.pop(key(entry, stamp))
        by_country[entry["country"]][decision] += 1
    if len(targets) != baseline["links"] or decisions or by_country != report["countries"]:
        raise ValueError("Original review did not reconcile")
    if sum(by_country.values(), collections.Counter()) != report["counts"]:
        raise ValueError("Content check totals do not reconcile")
    groups = report["differences"]
    totals = collections.Counter()
    for country in groups["countries"].values():
        n = {k:v for k,v in country.items() if k != "baseline"}
        if sum(n.values()) != country["baseline"]:
            raise ValueError("Country discrepancy total")
        totals.update(n)
    if dict(totals) != groups["counts"] or sum(totals.values()) != groups["total"]:
        raise ValueError("Unmatched keys do not reconcile")
    print(len(targets), "distinct source links and", sum(totals.values()), "identifier decisions reconciled")


if __name__ == "__main__":
    reconcile(Path(sys.argv[1]))
