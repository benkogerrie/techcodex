"""Update comparison evidence in an isolated checkout, never the underlying data.

Run after the primary job. Only a new failure, incomplete previous comparison,
or a check approaching expiry needs a new measurement. Review and publish the
evidence file through the normal branch checks. Exit 2 indicates differences
or failures that need attention, even though a report may have been written.
"""
import json
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
import tempfile

import secondary

REPORT = Path("data/freshness/independent.json")
STATUS = REPORT.with_name("status.json")
IDS = {**{c: c.lower() + "-register" for c in secondary.COUNTRIES}, "ECHA": "reach-candidate-list", "WORK": "workplace-inspections"}


def last(entry):
    return max(entry.get("attemptedAt") or "", entry.get("checkedAt") or "",
               entry.get("lastError", {}).get("at") or "")


def inspection_inputs():
    return {path: secondary.sha(Path(path).read_bytes()) for path in (
        "scripts/freshness/supplement.py", "scripts/freshness/bund.py",
        "data/freshness/supplement-pins.json", "src/data/inspections.ts")}


def bound(code, check):
    if not check or check.get("result") != "unchanged":
        return True
    if code == "WORK":
        return check.get("inputs") == inspection_inputs()
    if code == "ECHA":
        from candidate import binding
        return check.get("comparison", {}).get("inputs") == binding()
    expected = secondary.provenance(secondary.inputs(Path("."), code))
    return all(check.get(key) == value for key, value in expected.items())


def due(code, source, check, now):
    if source.get("result") == "changed" or check.get("result") == "changed":
        return False  # an unresolved change needs review
    if code == "WORK" and source.get("result") == "unverified" and not source.get("transientFailuresOnly"):
        return False
    if not bound(code, check):
        check = {}
    previous = last(check)
    if source.get("result") == "unverified" and last(source) > previous:
        return True
    latest = max(last(source), previous)
    if not latest:
        return True
    hours = (now - datetime.fromisoformat(latest)).total_seconds() / 3600
    latest_result = source if last(source) > previous else check
    return hours >= (24 if latest_result.get("result") == "unverified" else (42 if code in ("ECHA", "WORK") else 144))


def measure(code):
    if code == "WORK":
        from supplement import guarded, workplace, PINS
        started = secondary.stamp()
        files = inspection_inputs()
        report = guarded(workplace, json.loads(PINS.read_bytes())["workplace"])
        if files != inspection_inputs():
            raise RuntimeError("Inspection inputs changed")
        return {**report, "inputs":files, "startedAt":started}
    if code == "ECHA":
        from candidate import compare_publications
        from supplement import fetch
        return compare_publications(fetch)
    return secondary.measure(code)


def run():
    original = REPORT.read_bytes()
    before = STATUS.read_bytes()
    state, checks = json.loads(before), json.loads(original)
    now = datetime.now(timezone.utc)
    selected = [k for k, name in IDS.items() if due(k, state[name], checks.get(k, {}), now)]
    if not selected:
        print("No new measurements due.")
        return 0
    changed = False
    with ThreadPoolExecutor(max_workers=3) as pool:
        for code, result in zip(selected, pool.map(measure, selected)):
            print(code, result["result"], flush=True)
            checks[code] = result
            changed |= result["result"] != "unchanged"
    if STATUS.read_bytes() != before or REPORT.read_bytes() != original:
        raise RuntimeError("Comparison inputs changed during this run")
    with tempfile.NamedTemporaryFile(mode="w", dir=REPORT.parent, delete=False, encoding="utf-8") as f:
        json.dump(checks, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(f.name, REPORT)
    return 2 if changed else 0


if __name__ == "__main__":
    raise SystemExit(run())
