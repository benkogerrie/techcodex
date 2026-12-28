"""Read-only public-source measurements from the independent runner.

From the repo root: python -B scripts/freshness/secondary.py FR IT LT
Always writes one JSON report to stdout. Exit 1 means at least one source did
not match or was unavailable. Never apply the report to a different checkout.
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

COUNTRIES = ("FR", "IT", "LT")
VALIDATOR = 'import("./src/lib/national-sources.mjs").then(m=>m.readNational(process.argv[1]))'


def stamp():
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def inputs(root, code):
    if code not in COUNTRIES:
        raise ValueError("Unsupported register")
    name = code.lower()
    files = {"snapshot": f"data/eu/official/{name}.json", "importer": f"scripts/eu/official/{name}.py",
             "helper": "scripts/eu/official/fetch_public.py", "validator": "src/lib/national-sources.mjs"}
    if code == "LT":
        files["notices"] = "data/eu/review/notices.json"
    return {key: (path, (root / path).read_bytes()) for key, path in files.items()}


def provenance(files):
    return {"checkerSha256": sha(Path(__file__).read_bytes()),
            **{name + "Sha256": sha(raw) for name, (_, raw) in files.items()}}


def frame(code, raw):
    """Compare every field, including evidence, editions, all linked URLs and dates.

    Only LASA regenerates its retrieval clock on every run. Remove that one
    clock from its known positions after verifying the link dates agree.
    """
    data = json.loads(raw)
    if data["code"] != code or not data["records"]:
        raise ValueError("Wrong or empty source")
    rows = data["records"]
    keys = [(r["reg"].upper().replace(" ", ""), r.get("siteCode", "A")) for r in rows]
    if len(set(keys)) != len(rows):
        raise ValueError("Duplicate registration or site")
    if code == "LT":
        checked = data.pop("checkedAt")
        suffix = " · retrieved " + checked[:10]
        if not data["attribution"].endswith(suffix):
            raise ValueError("LASA attribution and retrieval date differ")
        data["attribution"] = data["attribution"].removesuffix(suffix)
        for row in rows:
            if not row["officialLinks"] or any(link.pop("checkedAt") != checked for link in row["officialLinks"]):
                raise ValueError("LASA link missing or dated differently")
    data["records"] = [row for _, row in sorted(zip(keys, rows))]
    return sha(json.dumps(data, sort_keys=True, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode())


def coverage(code, raw):
    source = json.loads(raw)
    rows = source["records"]
    if code == "FR":
        checked = sum(r.get("sourceKind") in ("profile", "certificate", "document")
                      or r["link"] == source["dataset"]["url"] for r in rows)
    elif code == "IT":
        checked = sum(bool(r.get("sourceKind")) or r["link"] == source["dataset"]["url"]
                      or r["link"].startswith(source["piemonte"]["url"] + "#page=") for r in rows)
    else:
        checked = len(rows)
    links = sum(len(r.get("officialLinks", [])) for r in rows)
    return {"registrationsCompared": checked, "retainedRegistrations": len(rows) - checked,
            "retainedMethodRows": sum(len(r["rows"]) for r in rows),
            "listedLinksCompared": links, "linksListedBySource": links if code == "LT" else 0,
            "retainedLinks": links if code != "LT" else 0}


def run(root, command, timeout):
    p = subprocess.run(command, cwd=root, capture_output=True, timeout=timeout)
    if p.returncode:
        # Never publish response bodies, stderr, contacts or query strings.
        message = p.stderr.decode("utf-8", "replace").splitlines()
        last = message[-1] if message else ""
        reason = re.search(r"HTTP(?: Error)? [1-5][0-9]{2}|\w*Timeout", last) or re.search(r"\w*Error", last)
        raise ValueError("Source check failed" + (" (" + reason[0] + ")" if reason else ""))
    return p.stdout


def measure(code, root=Path(".")):
    started = stamp()
    try:
        files = inputs(root, code)
        pins = provenance(files)
        snapshot, raw = files["snapshot"]
        reference = frame(code, raw)
        with tempfile.TemporaryDirectory() as work:
            scratch = Path(work)
            for path, content in files.values():
                (scratch / path).parent.mkdir(parents=True, exist_ok=True)
                (scratch / path).write_bytes(content)
            validate = ["node", "-e", VALIDATOR, code]
            run(scratch, validate, 30)
            cmd = [sys.executable, "-B", files["importer"][0]]
            if code == "FR":
                holders = [r for r in json.loads(raw)["records"] if r.get("sourceKind") in ("profile", "certificate", "document")]
                pages = {r["link"].split("#", 1)[0] for r in holders}
                expected = f"Checked {len(holders)} registrations across {len(pages)} public-sector publications"
                if not holders or run(scratch, cmd + ["--check-holders"], 1200).strip() != expected.encode():
                    raise ValueError("Incomplete holder coverage")
            # A successful exit without a new candidate proves nothing. All
            # three importers rewrite their file even for an identical edition.
            os.utime(scratch / snapshot, (1, 1))
            run(scratch, cmd, 900)
            if (scratch / snapshot).stat().st_mtime <= 1:
                raise ValueError("Importer produced no candidate")
            run(scratch, validate, 30)
            candidate = (scratch / snapshot).read_bytes()
            observed = frame(code, candidate)
        if pins != provenance(inputs(root, code)):
            raise ValueError("Inputs changed during comparison")
        return {"result": "unchanged" if reference == observed else "changed",
                "startedAt": started, "checkedAt": stamp(), **pins,
                "records": len(json.loads(raw)["records"]), "coverage": coverage(code, raw),
                "frameSha256": reference, "candidateFrameSha256": observed,
                "candidateSha256": sha(candidate)}
    except Exception as exc:
        at = stamp()
        message = str(exc) if type(exc) is ValueError else type(exc).__name__
        return {"result": "unverified", "startedAt": started, "attemptedAt": at,
                "lastError": {"at": at, "message": message[:120]}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("codes", nargs="+", type=str.upper, choices=COUNTRIES)
    codes = list(dict.fromkeys(parser.parse_args().codes))
    with ThreadPoolExecutor(max_workers=3) as pool:
        report = dict(zip(codes, pool.map(measure, codes)))
    print(json.dumps(report, indent=2))
    return int(any(r["result"] != "unchanged" for r in report.values()))


if __name__ == "__main__":
    sys.exit(main())
