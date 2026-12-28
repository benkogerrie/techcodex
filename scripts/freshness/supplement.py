"""Read-only comparison of selected INAB evidence, inspections, EA links and ECHA.

Run with --out PATH. Never accept a new publication as its own baseline. After
reviewing a change, maintain supplement-pins.json separately. No document text,
contacts or untrusted server messages are included in output.
"""
import argparse
import hashlib
import json
import re
import subprocess
import time
import unicodedata
import zlib
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from io import BytesIO
from zipfile import BadZipFile, ZipFile
from zoneinfo import ZoneInfo
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import requests
import bund
from bs4 import BeautifulSoup
from lxml import etree, html

ROOT = Path(__file__).resolve().parents[2]
PINS = ROOT / "data/freshness/supplement-pins.json"
IE = ROOT / "data/eu/official/ie.json"
INSPECTIONS = ROOT / "src/data/inspections.ts"
DIRECTORIES = "AT BG CY EE GR LU MT PT RO SI".split()
ECHA = "https://echa.europa.eu/candidate-list-table"
MAX_BYTES = 16 * 1024 * 1024


class Incomplete(Exception):
    """Only raise with a safe, fixed error message."""


def now():
    return datetime.now(timezone.utc)


def stamp():
    return now().strftime("%Y-%m-%dT%H:%M:%SZ")


def past(value, fmt):
    when = datetime.strptime(value, fmt).replace(tzinfo=timezone.utc)
    day = when.date()
    if when > now():
        raise Incomplete("future publication date")
    return day.isoformat()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def norm(text):
    return " ".join(unicodedata.normalize("NFKC", text).split())


def signature(data):
    return sha(json.dumps(data, ensure_ascii=False, sort_keys=True).encode())


def fetch(url):
    headers = {"User-Agent": "TechCodex-source-check/0.2 (+https://techcodex.org)"}
    host = urlsplit(url).netloc
    if host == "publications.europa.eu":
        headers.update({"Accept": "application/xhtml+xml", "Accept-Language": "eng"})
    large = host in {"www.bulletin-officiel.developpement-durable.gouv.fr", "www.fedlex.admin.ch",
                     "www.anmeldestelle.admin.ch"}
    deadline = time.monotonic() + (130 if large else 55)
    for _ in range(5):
        if urlsplit(url).scheme != "https" or urlsplit(url).netloc != host:
            raise Incomplete("unexpected redirect")
        if time.monotonic() > deadline:
            raise Incomplete("request deadline")
        time.sleep(0.55)
        with requests.get(url, headers=headers, allow_redirects=False, stream=True, timeout=(22, 90) if large else (8, 20)) as r:
            if r.is_redirect:
                url = urljoin(url, r.headers["Location"])
                # CELLAR publishes an HTTP Location even when HTTPS is available.
                if url.startswith("http://publications.europa.eu/resource/cellar/"):
                    url = "https:" + url[5:]
                continue
            if r.status_code in (502,503,504) and _ == 0:
                time.sleep(3)
                continue
            if r.status_code != 200:
                raise Incomplete(f"HTTP {r.status_code}")
            result = bytearray()
            for chunk in r.iter_content(64 * 1024):
                if len(result) + len(chunk) > MAX_BYTES or time.monotonic() > deadline:
                    raise Incomplete("response limit")
                result.extend(chunk)
            if not result:
                raise Incomplete("empty response")
            return bytes(result)
    raise Incomplete("redirect limit")


def report(result, note, **extra):
    at = stamp()
    item = dict(result=result, attemptedAt=at, note=note, **extra)
    if result != "unverified":
        item["checkedAt"] = at
    return item


def guarded(fn, *args):
    try:
        return fn(*args)
    except Incomplete as exc:
        detail = str(exc)
    except (requests.RequestException, OSError, subprocess.SubprocessError, etree.Error, BadZipFile, ValueError,
            TypeError, LookupError, AttributeError, EOFError, zlib.error, RuntimeError) as exc:
        detail = type(exc).__name__
    return report("unverified", f"Could not compare the official source ({detail}).")


def pdf_text(raw):
    if not raw.startswith(b"%PDF-"):
        raise Incomplete("expected PDF")
    out = subprocess.run(["pdftotext", "-layout", "-", "-"], input=raw,
                         capture_output=True, timeout=25, check=True)
    text = norm(out.stdout.decode("utf-8"))
    if len(text) < 400:
        raise Incomplete("PDF text incomplete")
    return text


def page(raw):
    return BeautifulSoup(raw, "html.parser")


def dutch_articles(raw, spec):
    # The current consolidated editions contain a new access date every day.
    # Restrict the signature to the actual provisions cited by this module.
    doc = html.fromstring(raw)
    if spec["marker"] not in doc.xpath("string(//title)"):
        raise Incomplete("wrong Dutch decree")
    header = norm(doc.xpath('string(//h2[contains(., "Geldend van")])'))
    date = re.search(r"Geldend van (\d{2}-\d{2}-\d{4}) t/m (heden|\d{2}-\d{2}-\d{4})", header)
    if not date:
        raise Incomplete("Dutch effective dates missing")
    past(date[1], "%d-%m-%Y")
    if date[2] != "heden" and datetime.strptime(date[2], "%d-%m-%Y").date() < now().date():
        raise Incomplete("expired Dutch edition")
    provisions = {}
    for el in doc.xpath('//div[@class="artikel" and @id]'):
        key = el.get("id").split("_Artikel")[-1]
        if key in spec["articles"]:
            body = norm(" ".join(child.text_content() for child in el if "article__header" not in child.get("class", "")))
            if len(body) < 40 or key in provisions:
                raise Incomplete("incomplete or ambiguous provision")
            provisions[key] = body
    if set(provisions) != set(spec["articles"]):
        raise Incomplete("Dutch article inventory changed")
    return signature(provisions)


def content(raw, spec):
    """Hash the publication, excluding site chrome. Include the article pointer."""
    if spec["selector"] == "articles":
        return dutch_articles(raw, spec)
    if spec["selector"] == "pdf":
        text = pdf_text(raw)
        # PDF bytes are stable across different Poppler releases on the runners.
        digest = sha(raw)
    else:
        doc = page(raw)
        main = doc.select_one(spec["selector"])
        if not main:
            raise Incomplete("publication not found")
        for el in main.select("script,style,nav,footer,noscript,aside"):
            el.decompose()
        text = norm(main.get_text(" ", strip=True))
        links = sorted(a["href"] for a in main.select("a[href]") if "wetten.overheid.nl" in a["href"])
        digest = signature([text, links])
    if len(text) < spec["minimum"] or spec["marker"] not in text:
        raise Incomplete("publication identity or text not confirmed")
    return digest


def xml_document(raw):
    parser = etree.XMLParser(resolve_entities=False, no_network=True, load_dtd=False)
    return etree.fromstring(raw, parser=parser)


def xml_signature(node):
    # Include headings, references, tables, values, units and footnotes.
    return sha(etree.tostring(node, method="c14n", with_comments=False))


def bwb_version(raw, code, today):
    root = xml_document(raw)

    def field(name):
        values = root.xpath("//*[local-name()=$name]/text()", name=name)
        if len(values) != 1:
            raise Incomplete("ambiguous SRU result")
        return values[0].strip()

    if field("numberOfRecords") != "1" or field("identifier") != code:
        raise Incomplete("unexpected SRU decree")
    uri = field("toestand")
    match = re.fullmatch(r"https?://wetten.overheid.nl/id/" + code + r"/(\d{4}-\d{2}-\d{2})/(\d+)", uri)
    if not match or match[1] != field("geldigheidsperiode_startdatum"):
        raise Incomplete("invalid SRU edition")
    if not date.fromisoformat(match[1]) <= today <= date.fromisoformat(field("geldigheidsperiode_einddatum")):
        raise Incomplete("SRU edition out of force")
    version = match[1] + "_" + match[2]
    url = f"https://repository.officiele-overheidspublicaties.nl/bwb/{code}/{version}/xml/{code}_{version}.xml"
    if field("locatie_toestand") != url:
        raise Incomplete("unexpected BWB publication location")
    return uri, url


def bwb_signature(raw, spec, uri):
    root = xml_document(raw)
    if root.tag != "toestand" or root.get("bwb-id") != spec["id"] or root.get("bwb-ng-vast-deel") != uri:
        raise Incomplete("BWB document and SRU record disagree")
    articles = {}
    for node in root.iter("artikel"):
        number = node.findtext("kop/nr")
        if number in spec["articles"]:
            if number in articles or node.get("status") != "goed" or len(norm(" ".join(node.itertext()))) < 40:
                raise Incomplete("ambiguous or incomplete BWB article")
            articles[number] = xml_signature(node)
    if set(articles) != set(spec["articles"]):
        raise Incomplete("missing BWB article")
    return signature(articles)


def german_signature(raw, source):
    with ZipFile(BytesIO(raw)) as archive:
        if archive.namelist() != [source["decree"] + ".xml"]:
            raise Incomplete("unexpected German XML archive")
        with archive.open(archive.namelist()[0]) as member:
            data = member.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise Incomplete("XML size limit")
    root = xml_document(data)
    if root.tag != "dokumente" or root.get("doknr") != source["decree"]:
        raise Incomplete("wrong German decree")
    sections = [n for n in root.findall("norm") if n.findtext("metadaten/enbez") == source["section"]]
    if len(sections) != 1 or sections[0].find("textdaten/text/Content") is None:
        raise Incomplete("missing or ambiguous German section")
    section = sections[0]
    past(section.attrib.pop("builddate"), "%Y%m%d%H%M%S")
    return xml_signature(section)


def structured(spec, cache):
    source = spec["xml"]
    if spec["selector"] == "articles":
        today = now().astimezone(ZoneInfo("Europe/Amsterdam")).date()
        uri, url = bwb_version(fetch(source["sru"] + today.isoformat()), spec["id"], today)
        if url != source["url"]:
            return report("changed", "The current SRU edition differs from the reviewed BWB XML.")
        digest = bwb_signature(fetch(url), spec, uri)
    else:
        url = source["url"]
        if url not in cache:
            try:
                cache[url] = fetch(url)
            except (Incomplete, requests.RequestException) as exc:
                cache[url] = exc
        # Only a network timeout permits a second presentation. Never
        # substitute another result for a changed or unrecognised text.
        if isinstance(cache[url], requests.Timeout):
            print("inspection", spec["id"], "GII timeout, checking the federal RIS edition", flush=True)
            result = bund.compare(source, cache, fetch)
            return report(result, "German federal legal portal, dated XML edition.")
        if isinstance(cache[url], Exception):
            raise cache[url]
        digest = german_signature(cache[url], source)
    return report("unchanged" if digest == source["sha256"] else "changed", "Official XML comparison.")


def publication(spec):
    observed = content(fetch(spec["url"]), spec)
    return report("unchanged" if observed == spec["sha256"] else "changed", "Publication comparison.")


def workplace(pins):
    past(pins["reviewed"], "%Y-%m-%d")
    if sha(INSPECTIONS.read_bytes()) != pins["moduleSha256"]:
        raise Incomplete("inspection source inventory needs review")
    groups = {}
    for spec in pins["sources"]:
        groups.setdefault(urlsplit(spec["url"]).netloc, []).append(spec)

    def visit(group):
        cache, results = {}, []
        for source in group:
            code = source["id"]
            item = guarded(structured, source, cache) if "xml" in source else guarded(publication, source)
            print("inspection", code, item["result"], item["note"], flush=True)
            # The Dutch web view is an independent official source. Never
            # replace an observed change with a successful secondary check.
            if source["selector"] == "articles" and "xml" in source and item["result"] == "unverified":
                item = guarded(publication, source)
                print("inspection", code, "wetten", item["result"], item["note"], flush=True)
            results.append((code, item))
        return results

    with ThreadPoolExecutor(max_workers=4) as pool:
        results = [r for group in pool.map(visit, groups.values()) for r in group]
    mismatches = [k for k, item in results if item["result"] == "changed"]
    failures = [k for k, item in results if item["result"] == "unverified"]
    counts = dict(Counter(item["result"] for _, item in results))
    if not results:
        raise Incomplete("empty inspection inventory")
    note = f'{counts.get("unchanged", 0)}/{len(results)} inspection sources match. '
    note += "Includes ten cited Dutch articles. Legal applicability requires review."
    ris = sum(item.get("note", "").startswith("German federal legal portal") for _, item in results)
    if ris:
        note += f" Used the German federal RIS edition for {ris} provisions after download timeouts."
    if mismatches:
        note += " Review changes to " + ", ".join(mismatches) + "."
    if failures:
        note += " Unverified: " + ", ".join(failures) + "."
    status = "changed" if mismatches else "unverified" if failures else "unchanged"
    # Report timeouts separately. An unexpected document is never a connectivity error.
    transport = status == "unverified" and all(
        item["note"].endswith(("(ConnectTimeout).", "(ReadTimeout).", "(Timeout).", "(ConnectionError)."))
        for _, item in results if item["result"] == "unverified")
    return report(status, note, counts=counts, transientFailuresOnly=transport)


def index_rows(raw):
    marker = re.search(r"\bvar\s+gridData\s*=\s*", raw.decode("utf-8"))
    if not marker:
        raise Incomplete("INAB index unavailable")
    rows = json.JSONDecoder().raw_decode(raw.decode("utf-8")[marker.end():])[0]
    if not isinstance(rows, list) or not rows or any(not isinstance(r, list) or len(r) < 5 for r in rows):
        raise Incomplete("INAB table incomplete")
    return rows


def sample(record, rows, pin):
    reg = record["reg"]
    hits = [r for r in rows if re.search(r"\b" + re.escape(reg) + r"\s+Scope\b", r[3], re.I)]
    if not hits:
        raise Incomplete("INAB schedule no longer identified")
    if len(hits) != 1:
        raise Incomplete("ambiguous INAB schedule")
    row = hits[0]
    hrefs = {urljoin("https://www.inab.ie", a["href"]) for cell in (row[0], row[3], row[4])
             for a in page(cell).select("a[href]")}
    # Preserve the association and public-access qualification, independent of file size labels.
    if ({record["link"], record["evidence"]} - hrefs or
            signature([norm(page(row[0]).get_text(" ")), norm(row[1]), norm(row[2])]) != pin["listing"]):
        return "changed"
    raw = fetch(record["evidence"])
    text = pdf_text(raw)
    edition = re.search(r"Edition (\d+), (\d{2}/\d{2}/\d{4})", text)
    if not edition or "INAB Registration No. " + reg + " " not in text:
        raise Incomplete("INAB registration or edition missing")
    issued = past(edition[2], "%d/%m/%Y")
    if (issued != pin["issued"] or int(edition[1]) != pin["edition"] or sha(raw) != pin["schedule"]
            or not all(m in text for m in pin["markers"])):
        return "changed"
    target = fetch(record["link"])
    if "certificate" in pin:
        cert = pdf_text(target)
        expiry = re.search(r"Expiry date of this certificate of accreditation:\s*(\d{2}/\d{2}/\d{4})", cert)
        if not expiry or f"Registration number: {reg} " not in cert:
            raise Incomplete("INAB certificate incomplete")
        if datetime.strptime(expiry[1], "%d/%m/%Y").date() < now().date() or sha(target) != pin["certificate"]:
            return "changed"
    else:
        links = page(target).select("main a[href]")
        if not links:
            raise Incomplete("INAB profile missing")
        if record["evidence"] not in {urljoin(record["link"], a["href"]) for a in links}:
            return "changed"
    return "unchanged"


def ireland(pins):
    doc = json.loads(IE.read_bytes())
    past(doc["checkedAt"], "%Y-%m-%dT%H:%M:%SZ")
    if signature(doc["records"]) != pins["records"] or doc["source"] != pins["source"]:
        raise Incomplete("INAB sample needs review")
    rows = index_rows(fetch(doc["source"]))
    changed, failed = [], []
    for r in doc["records"]:
        reg = r["reg"]
        try:
            if sample(r, rows, pins[reg]) == "changed":
                changed.append(reg)
        except (Incomplete, requests.RequestException, OSError, ValueError, LookupError,
                TypeError, subprocess.SubprocessError):
            failed.append(reg)
    note = "Only the 5T and 394T references and schedules are compared. 394T is marked unavailable to the public."
    if failed:
        note += " Unverified: " + ", ".join(failed) + "."
    if changed:
        drift = {k: {"count": len(v), "registrations": v}
                 for k, v in (("added", []), ("removed", []), ("changed", changed))}
        return report("changed", note + " Review the affected references.", drift=drift)
    return report("unverified" if failed else "unchanged", note)


def ea_index(url):
    rows = json.loads(fetch(url))
    if len(rows) != 1:
        raise Incomplete("ambiguous EA response")
    cards = page(rows[0]["content"]["rendered"]).select(".ea-members-container")
    if len(cards) < len(DIRECTORIES):
        raise Incomplete("EA directory incomplete")
    return cards


def directory(body, cards, lu_pin):
    if not cards:
        raise Incomplete("EA member cards unavailable")
    country = body["country"]
    matches = [c for c in cards if c.h5 and norm(c.h5.get_text()) == country]
    if len(matches) != 1:
        raise Incomplete("EA identity missing or ambiguous")
    card = matches[0]
    labels = [norm(x.get_text()) for x in card.select(".ea-members-header h5, .ea-members-header h4")]
    links = sorted((norm(a.get_text()), a["href"].strip()) for a in card.select(".ea-members-scope a[href]"))
    expected = sorted((s["scope"], s["cab_database_url"]) for s in body["ea_mla_scopes"])
    if not links or len(labels) != 3:
        raise Incomplete("EA profile incomplete")
    # EA profile URLs themselves can show only an empty WordPress post. Compare
    # their identity and the independent member card containing the actual links.
    doc = page(fetch(body["ea_annuaire_url"]))
    if not doc.title or not doc.select_one("article.annuaire"):
        raise Incomplete("EA profile not recognised")
    # EA can regenerate WordPress post IDs without changing a member.
    same = (labels == [country, body["acronym"], body["official_name"]] and links == expected
            and norm(doc.title.get_text()).split(" - ")[0] == country)
    note = "EA authority identity and directory links only. No national register entries or individual scopes verified."
    if body["country_iso2"] == "LU":
        # The public API substitutes the official search form for retired subpages.
        doc = page(fetch(lu_pin["url"]))
        form = doc.select_one("main form[action]")
        if not form or not doc.h1:
            raise Incomplete("Luxembourg search form unavailable")
        same = same and signature([norm(doc.h1.get_text()), form["action"]]) == lu_pin["form"]
    if any(re.search(r"https?://", href[8:]) for _, href in links):
        note += " A malformed EA link is excluded by TechCodex."
    if not same:
        note += " Review the changed profile or links."
    return report("unchanged" if same else "changed", note, counts={"scopeLinks": len(links)})


def directories(pins):
    bodies = json.loads((ROOT / "specs/v0.5/module-13-ea-rva.json").read_bytes())["ea_directory"]["bodies"]
    selected = {b["country_iso2"]: b for b in bodies if b["country_iso2"] in DIRECTORIES}
    try:
        cards = ea_index(pins["eaSource"])
    except (requests.RequestException, Incomplete, ValueError, LookupError, TypeError):
        cards = None
    results = {}
    for code in DIRECTORIES:
        body = selected.get(code)
        if not body or body["ea_source_url"] != pins["eaSource"]:
            item = report("unverified", "EA source mapping needs review.")
        else:
            item = guarded(directory, body, cards, pins["luxembourg"])
        results[code.lower() + "-directory"] = item
    return results


def echa_table(raw, snapshot):
    doc = page(raw)
    count = re.search(r"Showing [\d,]+\s*[-–]\s*[\d,]+ of ([\d,]+) results", norm(doc.get_text(" ")), re.I)
    rows = doc.select("tbody.table-data > tr")
    if not rows or not count:
        raise Incomplete("no complete ECHA table or official total")
    total = int(count[1].replace(",", ""))
    if not 0 < len(rows) <= total:
        raise Incomplete("inconsistent ECHA table")
    seen = []
    for row in rows:
        cells = [norm((cell.select_one(".multiFieldTable") or cell).get_text(" ", strip=True))
                 for cell in row.find_all("td", recursive=False)]
        name = row.select_one("a.substanceNameLink")
        if not name or len(cells) < 6:
            raise Incomplete("unrecognised ECHA row")
        day = past(cells[3], "%d-%b-%Y")
        seen.append((norm(name.get_text()), cells[1] or "-", cells[2] or "-", day, cells[4], cells[5]))
    expected = [(norm(item["name"]), item["ecNumber"] or "-", item["casNumber"] or "-",
                 past(item["inclusionDate"], "%Y-%m-%d"), norm(" ".join(i["label"] for i in item["reasons"])),
                 norm(item["decision"] or "")) for item in snapshot]
    if len(set(seen)) != len(seen):
        raise Incomplete("duplicate ECHA rows")
    if total != len(expected) or Counter(seen) - Counter(expected):
        return report("changed", "ECHA Candidate List total or visible entries differ. Review the official list.")
    if len(seen) != total:
        raise Incomplete("only a partial ECHA list was available")
    return report("unchanged", "Compared all Candidate List names, EC and CAS numbers, dates, reasons and decisions.")


def echa():
    # The official transition notice at ECHA covers this table through 14 Jan
    # 2027. A stale copy must not renew the clock after migration to ECHA CHEM.
    if now().date().isoformat() > "2027-01-14":
        raise Incomplete("legacy table retired, verify with ECHA CHEM")
    snapshot = json.loads((ROOT / "src/data/reach/generated/svhc.json").read_bytes())
    return echa_table(fetch(ECHA), snapshot)


def run():
    pins = json.loads(PINS.read_bytes())
    with ThreadPoolExecutor(max_workers=4) as pool:
        ea = pool.submit(directories, pins)
        ie = pool.submit(guarded, ireland, pins["ireland"])
        work = pool.submit(guarded, workplace, pins["workplace"])
        from candidate import compare_publications
        candidate = guarded(compare_publications, fetch)
        if candidate["result"] == "unverified":
            candidate["note"] += " Check the ECHA Candidate List directly before relying on the snapshot."
        return {**ea.result(), "ie-register": ie.result(), "workplace-inspections": work.result(),
                "reach-candidate-list": candidate}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    output = run()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(output, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    for key, result in output.items():
        print(key, result["result"], result["note"])
