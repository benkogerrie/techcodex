"""Rerun the national source scripts and compare the result with the snapshot.

Usage: national.py [country codes]. Without codes, take the oldest checks first.
CZ, DK, FI, LT and SK replace the snapshot after a small, valid change. Their
scripts already withhold reviewed method labels when a document changes.
PL, HU, FR, ES and IT contain manual reviews tied to one edition. For those
countries only the difference is recorded. Nothing is merged without review.
"""
import json
import re
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

STATUS = Path("data/freshness/status.json")
PUBLISH = {"CZ", "DK", "FI", "LT", "SK"}
COMPARE = {"PL": [[]], "HU": [[]], "IT": [[]], "FR": [["--check-holders"], []], "ES": [["--check-publications"], []]}
PER_RUN, REST = 3, timedelta(days=2, hours=18)
IGNORED = {"checkedAt", "officialLinks", "evidence"}


def key(row):
    return row["reg"] + (" " + row["siteCode"] if row.get("siteCode") else "")


def facts(row, country=None):
    item = {k: v for k, v in row.items() if k not in IGNORED and v not in (None, "", [], False)}
    if country == "PL" and row.get("rows") and row.get("evidence"):
        # PCA issues temporary paths. pl.py attaches a method only after the
        # fresh PDF matches the reviewed digest. Keep the profile, registration,
        # method labels and page in the comparison. Never ignore a lost method.
        from urllib.parse import quote
        reg = quote(row["reg"])
        page = re.fullmatch(r"https://bip\.pca\.gov\.pl/storage/file/e-accreditations/\d{4}/\d{2}/\d{2}/[0-9a-f]{32}/"
                            + re.escape(reg) + r"\.pdf#page=(\d+)", row["link"])
        profile = "https://bip.pca.gov.pl/wykazy-i-archiwa/akredytacje-aktywne/laboratoria-badawcze/" + reg + ",podmiot.html"
        if page and row["evidence"] == profile:
            item["link"] = profile + "#page=" + page[1]
    return item


def compare(old, new):
    a, b = ({key(r): facts(r, d.get("code")) for r in d["records"]} for d in (old, new))
    return (sorted(b.keys() - a.keys()), sorted(a.keys() - b.keys()), sorted(k for k in a.keys() & b.keys() if a[k] != b[k]))


def acceptable(old, diff):
    size, (added, removed, changed) = len(old["records"]), diff
    return len(removed) <= 3 + size * .03 and len(added) <= 5 + size * .05 and len(changed) <= 5 + size * .1


def valid(code):
    script = f'import("./src/lib/national-sources.mjs").then(m => m.readNational("{code}"))'
    return subprocess.run(["node", "-e", script], capture_output=True, text=True)


def stamp():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def check(code):
    path = Path(f"data/eu/official/{code.lower()}.json")
    before = path.read_text(encoding="utf-8")
    try:
        for flags in COMPARE.get(code, [[]]):
            run = subprocess.run([sys.executable, f"scripts/eu/official/{code.lower()}.py", *flags],
                                 capture_output=True, text=True, timeout=45 * 60)
            if run.returncode:
                raise RuntimeError((run.stderr.strip().splitlines() or ["no message"])[-1])
        old, new = json.loads(before), json.loads(path.read_text(encoding="utf-8"))
        diff = compare(old, new)
        drift = {k: {"count": len(v), "registrations": v[:200]} for k, v in zip(("added", "removed", "changed"), diff)}
        result = {"checkedAt": stamp()}
        if code in PUBLISH and acceptable(old, diff):
            problem = valid(code)
            if problem.returncode:
                raise RuntimeError("Rejected snapshot: " + (problem.stderr.strip().splitlines() or [""])[-1])
            return {**result, "result": "published", "lastUpdate": {k: v["count"] for k, v in drift.items()}}
        path.write_text(before, encoding="utf-8")
        if any(diff):
            note = "The register changed. " + ("The change is unusually large and" if code in PUBLISH else "The reviewed snapshot") + " awaits review. Listed registrations differ from this snapshot."
            return {**result, "result": "changed", "drift": drift, "note": note}
        return {**result, "result": "unchanged"}
    except (RuntimeError, subprocess.TimeoutExpired, ValueError, KeyError, OSError, TypeError) as error:
        path.write_text(before, encoding="utf-8")
        return {"lastError": {"at": stamp(), "message": str(error)[:240]}}


def due(state, now):
    # An attempt counts as a visit, so a blocked source is not requested daily.
    def last(code):
        s = state.get(code.lower() + "-register", {})
        return max(s.get("checkedAt") or "", s.get("attemptedAt") or "", s.get("lastError", {}).get("at", ""))
    codes = sorted(PUBLISH | COMPARE.keys(), key=lambda c: (last(c), c))
    return [c for c in codes if last(c) < (now - REST).strftime("%Y-%m-%dT%H:%M:%SZ")][:PER_RUN]


def selection(codes, state):
    codes = list(dict.fromkeys(c.upper() for c in codes))
    if any(c not in PUBLISH and c not in COMPARE for c in codes):
        raise ValueError("Unsupported register code")
    if codes:
        return codes
    # Revisit failures and changes recorded before attempt timestamps were
    # introduced. Normal scheduling resumes after the first new measurement.
    pending = [code for code in sorted({"PL", "LT", "IT", "FR"})
               if (s := state.get(code.lower() + "-register", {})) and not s.get("attemptedAt")
               and (s.get("lastError") or s.get("result") == "changed")]
    return pending or due(state, datetime.now(timezone.utc))


def main():
    state = json.loads(STATUS.read_text(encoding="utf-8"))
    for code in selection(sys.argv[1:], state):
        name = code.lower() + "-register"
        outcome = check(code)
        # A failed attempt keeps the previous comparison date, which then expires.
        state[name] = {"result": "unverified", **state.get(name, {}), **outcome} if "lastError" in outcome else outcome
        print(code, json.dumps({k: v for k, v in state[name].items() if k != "drift"}, ensure_ascii=False), flush=True)
        STATUS.write_text(json.dumps(state, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
