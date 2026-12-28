"""Refresh the ministry directory projection in fr.json without refetching Cofrac.

Run python3 scripts/eu/official/fr.py. Only the ministry's Organisme and Org
Cofrac fields survive each input row. Never save the input CSV or log a row.
"""
import csv
import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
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


def main():
    data = json.loads(OUTPUT.read_text(encoding="utf-8"))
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
        "Only organisational identifiers and names are retained from it."
    )
    data["scope"] = (
        "Selected metal tests from four laboratory annexes. "
        f'The ministry’s building diagnostics list of {dataset["updatedAt"][:10]} adds {len(bodies)} certification bodies. '
        "Certificate links alone establish no test methods. Check revisions and restrictions with Cofrac."
    )
    data["attribution"] = "Cofrac · selected annexes. " + dataset["attribution"]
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
