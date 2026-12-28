"""Refresh a dated CC0 register snapshot from DANAK's public area search.

Requires requests and beautifulsoup4. Use only the register's case identifiers,
legal organisations, cities and exact public routes. Keep method examples separate.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import json
from pathlib import Path
import re

import requests
from bs4 import BeautifulSoup

TARGET = Path(__file__).resolve().parents[3] / "data/eu/official/dk.json"
SOURCE = 'https://danak.dk/find-en-akkrediteret-virksomhed'
FORM = 'https://published.danak.dk/mikras_find.asp'
CATALOG = 'https://datavejviser-indtastning.digst.govcloud.dk'
DATASET = 'danak-register-over-akkrediterede-virksomheder'
RESOURCE = '684f10de-f073-4304-963c-a13c8f9cdb33'
TERMS = f"{CATALOG}/dataset/{DATASET}/resource/{RESOURCE}"
SUSPENDED = SOURCE + '/suspendering-af-hele-eller-dele-af-akkrediteringer'
CLOSED = SOURCE + '/ophorte-og-suspenderede-akkrediteringer'
API = 'https://api.registry.danak.dk/graphql'
QUERY = """query getAllSearchResults($searchId: Int!) {
  allSearchResults(condition: {searchId: $searchId}) {
    nodes { case { ident name serial customer { nodes { name address { city } } } } }
  }
}"""


def html(url):
    response = requests.get(url, timeout=40)
    response.raise_for_status()
    return BeautifulSoup(response.content, "html.parser")


def check_terms():
    response = requests.get(CATALOG + '/api/3/action/package_show', params={'id': DATASET}, timeout=30)
    response.raise_for_status()
    meta = response.json()['result']
    if (meta["license_id"] != 'http://publications.europa.eu/resource/authority/licence/CC0' or
            not any(r['id'] == RESOURCE and r['url'] == SOURCE for r in meta["resources"])):
        raise ValueError('Check DANAK resource and licence')


def search(sector):
    name, code = sector
    page = requests.post(FORM, data={'subsearch': 'Søg', 'search': '', 'sektorsel': code}, timeout=45)
    page.raise_for_status()
    if not re.fullmatch(r"https://registry\.danak\.dk/\d+", page.url):
        raise ValueError("Check Danish results page for " + name)
    # This search ID is assigned by the official form for this request.
    n = int(page.url.split('/')[-1])
    response = requests.post(API, json=dict(query=QUERY, variables=dict(searchId=n)), timeout=45)
    response.raise_for_status()
    result = response.json()
    if result.get("errors"):
        raise ValueError("Incomplete DANAK response")
    return name, result['data']['allSearchResults']['nodes']


def notices(page):
    table = page.select_one("table")
    if not table or "Reg. nr." not in table.get_text(" ", strip=True):
        raise ValueError("Review status table")
    rows = {}
    for tr in table.select("tr")[1:]:
        cells = [v.get_text(" ", strip=True) for v in tr.select("th,td")]
        if not re.fullmatch(r"\d{1,5}", cells[2]) or not re.fullmatch(r"\d{4}-\d\d-\d\d", cells[0]):
            raise ValueError("Review Danish status entry")
        rows[int(cells[2])] = cells[0]
    return rows


def snapshot(groups, prior, suspended, closed):
    merged = {}
    counts = []
    nulls = 0
    for name, nodes in groups:
        cases = [item["case"] for item in nodes if item is not None]
        if len(cases) < 20 or len(nodes) - len(cases) > 1:
            raise ValueError("Check missing Danish area results")
        nulls += len(nodes) - len(cases)
        counts.append(f"{name} {len(cases)}")
        for case in cases:
            if merged.setdefault(case["ident"], case) != case:
                raise ValueError("Disagreement across Danish sectors")
    cases = list(merged.values())
    stamp = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    previous = {r["reg"]: r for r in prior['records']}
    reviewed = {key: r for key, r in previous.items() if r["rows"]}
    records = {}
    seen = set()
    for case in cases:
        serial = case["serial"]
        reg = case["ident"]
        customers = case['customer']['nodes']
        if (len(customers) != 1 or not re.fullmatch(r"0[456]-\d{4}", reg) or
                reg in records or not isinstance(serial, int) or serial in seen or int(reg[3:]) != serial):
            raise ValueError("Check Danish testing number, aliases and holder")
        seen.add(serial)
        company = customers[0]
        name = " ".join(json.loads(company["name"])["da"].split())
        city = " ".join((company['address']['city'] or "").split())
        category = " ".join(json.loads(case["name"])["en"].split())
        if (not name or not re.search("test|calibration|medical", category, re.I) or re.search(r"[<>@]", name + city + category)):
            raise ValueError("Review change to Danish holder or activity")
        if previous.get(reg, {}).get("name") != name and not re.search(
                r"\b(A/S|ApS|I/S|P/S|AMBA|Ltd|GmbH|AG|AS|AB|Hospital|Universitet|Region|Kommune)\b", name, re.I):
            raise ValueError(f"{reg} review company name before publication")
        url = f'https://registry.danak.dk/registry/{serial}'
        entry = dict(reg=reg, name=name, city=city, category=category, link=url, rows=[])
        if serial in suspended or serial in closed:
            text = "Suspension recorded " + suspended[serial] if serial in suspended else "Cessation recorded " + closed[serial]
            entry.update(status=text + ". Check the covered activity with DANAK.", restricted=True,
                         evidence=SUSPENDED if serial in suspended else CLOSED)
        elif reg in reviewed:
            old = reviewed[reg]
            if old["name"] != name or old["link"] != url:
                raise ValueError("Check changed method reference " + reg)
            entry.update(evidence=old["evidence"], rows=old["rows"], city=old["city"],
                         checkedAt=old.get("checkedAt",prior["checkedAt"]))
        records[reg] = entry
    if len(records) < 190 or len(records) < len(previous)*.9 or not reviewed.keys() <= records.keys():
        raise ValueError("Incomplete Danish directory or changed reviewed registrations")
    ordered = [records[k] for k in sorted(records)]
    n = sum(bool(r['rows']) for r in ordered)
    return dict(code='DK', source=SOURCE, terms=TERMS,
                basis="The Danish government catalogue marks the DANAK register HTML distribution as CC0 1.0. Only organisation names, case numbers, categories, cities and public profile links are indexed. Technical documents remain with DANAK.",
                checkedAt=stamp, extent="directory",
                attribution="DANAK · general register search · Danish government data catalogue · CC0 1.0",
                scope=f"{len(ordered)} distinct case numbers from DANAK’s sector searches ({', '.join(counts)}). {nulls} blank results omitted. Other sectors excluded. Selected methods from {n} reviewed method lists only. DANAK warns of gaps in detailed searches. Check the current method table, site and status. The tensile test for 04-0445 leaves the site unspecified. A cited standard may form part of an in-house procedure.",
                records=ordered)


def main():
    check_terms()
    form = html(SOURCE).select_one("form[name=searchform]")
    if not form or form.get("action") != FORM:
        raise ValueError("Review the DANAK public form")
    sectors = {o.get_text(strip=True): o["value"] for o in form.select("select[name=sektorsel] option[value]")}
    choices = ("Prøvning", "Kalibrering", "Medicinsk undersøgelse")
    with ThreadPoolExecutor(max_workers=2) as pool:
        groups = list(pool.map(search, [(name, sectors[name]) for name in choices]))
    data = snapshot(groups, json.loads(TARGET.read_text(encoding="utf-8")),
                    notices(html(SUSPENDED)), notices(html(CLOSED)))
    tmp = TARGET.with_suffix('.json.tmp')
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    tmp.replace(TARGET)
    print(data["scope"])


if __name__ == "__main__":
    main()
