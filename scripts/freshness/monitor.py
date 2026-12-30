"""Orchestrate the daily comparison. Run from the repository root.
Without --publish, keep register files untouched and print the measurements.
Only --publish prepares eligible changes for the workflow’s validation steps.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import national
from food import check_editions

STATUS = Path("data/freshness/status.json")
HERE = Path(__file__).parent.resolve()
FOOD = {"food-editions", "food-publications"}


def coverage():
    program = 'import {SOURCES} from "./scripts/freshness/registry.mjs"; console.log(JSON.stringify(SOURCES))'
    sources = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", program], timeout=20))
    groups = {key: set() for key in ["feeds", "progress", "national", "supplement", "laws"]}
    # Read by hand and labelled so. There is nothing to compare or to restart.
    sources = [s for s in sources if s.get("result") != "not_monitored"]
    for source in sources:
        name = source["id"]
        if name in FOOD:
            continue
        if source.get("feed", "").startswith("data/progress/"):
            group = "progress"
            # An empty list is a valid reading here. Its own daily job dates it.
            reading = json.loads(Path(source["feed"]).read_bytes())
            if reading["id"] != name or not isinstance(reading["entries"], list) or not reading["checkedAt"]:
                raise ValueError(f"Incomplete reading {name}")
            if "cron:" not in Path(".github/workflows", source["workflow"]).read_text():
                raise ValueError(f"No scheduled job for {name}")
        elif source.get("feed"):
            group = "feeds"
            # Feed dates belong to the six daily importers. Never advance one here.
            summary = json.loads(Path(source["feed"]).read_bytes())
            if not summary["registrations"] or not summary["checkedAt"]:
                raise ValueError(f"Incomplete feed {name}")
            workflow = Path(".github/workflows", source["workflow"]).read_text()
            if "python " not in workflow or "cron:" not in workflow:
                raise ValueError(f"No scheduled Python importer for {name}")
        elif name in {"ie-register", "workplace-inspections", "reach-candidate-list"} or name.endswith("-directory") and "country" in source:
            group = "supplement"
        elif name.endswith("-register"):
            group = "national"
        else:
            group = "laws"
        groups[group].add(name)
    if {k.lower() + "-register" for k in national.PUBLISH | national.COMPARE.keys()} != groups["national"]:
        raise ValueError("National importer list and source registry disagree")
    if len(set().union(FOOD, *groups.values())) != len(sources):
        raise ValueError("Incomplete or duplicate coverage")
    return groups


def law_checks():
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp, "status.json")
        path.write_text("{}")
        subprocess.run(["node", "scripts/freshness/laws.mjs"], timeout=2400,
                       env={**os.environ, "COMPARISON_FILE": str(path)}, check=True)
        return json.loads(path.read_bytes())


def extra_checks():
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp, "status.json")
        subprocess.run([sys.executable, HERE / "supplement.py", "--out", path], timeout=900, check=True)
        return json.loads(path.read_bytes())


def publications():
    from food_publications import check_publications
    return {"food-publications": check_publications()}


def merge(previous, value, now):
    current = dict(value)
    current.setdefault("attemptedAt", now)
    if "detail" in current:
        current["note"] = current.pop("detail")[:600]
    if current.get("result") in ("unchanged", "changed", "published") and not current.get("lastError"):
        current.setdefault("checkedAt", now)
        return current
    # Failed checks cannot clear a known change, invent a check date or
    # refresh the clock on an earlier successful comparison.
    error = current.get("lastError") or {"at": now, "message": current.get("note", "Comparison failed")[:240]}
    prior = dict(previous) if previous.get("result") == "changed" else {"result": "unverified"}
    if previous.get("checkedAt"):
        prior["checkedAt"] = previous["checkedAt"]
    if current.get("comparison") and prior["result"] != "changed":
        prior["comparison"] = current["comparison"]
    if current.get("transientFailuresOnly") and prior["result"] != "changed":
        prior["transientFailuresOnly"] = True
    if current.get("note") and prior["result"] != "changed":
        prior["note"] = current["note"]
    return {**prior, "attemptedAt": current["attemptedAt"], "lastError": error}


def run_group(ids, task):
    try:
        results = task()
        if set(results) != ids or not all(isinstance(v, dict) for v in results.values()):
            raise ValueError("Unexpected comparison keys")
    except Exception as exc:
        print("Failed", sorted(ids), str(exc)[:180], file=sys.stderr)
        results = {key: {"result": "unverified", "note": f"Comparison failed ({type(exc).__name__}). Check workflow logs."} for key in ids}
    return national.stamp(), results


def edited_importers():
    """On a push or pull request exercise the touched country scripts immediately."""
    if os.environ.get("GITHUB_EVENT_NAME") not in {"push", "pull_request"}:
        return []
    paths = subprocess.check_output(["git", "diff", "--name-only", "HEAD^", "HEAD", "--",
                                     "scripts/eu/official/"], text=True, timeout=15).splitlines()
    return sorted(c for c in national.PUBLISH | national.COMPARE.keys()
                  if f"scripts/eu/official/{c.lower()}.py" in paths)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--publish", action="store_true", help="Update the workflow checkout after comparison")
    parser.add_argument("--out", type=Path, help="Local report file for a dry run")
    parser.add_argument("countries", nargs="*")
    args = parser.parse_args()
    groups = coverage()
    state = {**json.loads(STATUS.with_name("initial-checks.json").read_bytes()), **json.loads(STATUS.read_bytes())}
    codes = national.selection(args.countries or os.environ.get("COUNTRIES", "").split() or edited_importers(), state)
    print("Source groups", {key: len(ids) for key, ids in groups.items()}, "food", len(FOOD), "rotation", codes, flush=True)
    jobs = [(groups["laws"], law_checks), (groups["supplement"], extra_checks),
            ({"food-editions"}, lambda: {"food-editions": check_editions()}), ({"food-publications"}, publications)]
    with ThreadPoolExecutor(max_workers=4) as pool:
        running = [pool.submit(run_group, keys, fn) for keys, fn in jobs]
        if args.publish:
            for code in codes:
                name = code.lower() + "-register"
                state[name] = merge(state.get(name, {}), national.check(code), national.stamp())
                print(name, state[name]["result"], flush=True)
        for future in running:
            now, results = future.result()
            for name, value in results.items():
                state[name] = merge(state.get(name, {}), value, now)
                print(name, state[name]["result"], flush=True)
    payload = json.dumps(state, ensure_ascii=False, indent=1) + "\n"
    if args.publish:
        STATUS.write_text(payload, encoding="utf-8")
    elif args.out:
        args.out.write_text(payload, encoding="utf-8")
    else:
        print(payload)


if __name__ == "__main__":
    main()
