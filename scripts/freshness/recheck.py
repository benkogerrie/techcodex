"""Reproduce the rotating comparisons in isolation, e.g. recheck.py FR IT LT.

Print a review receipt as JSON. No status, register or publication is updated.
A receipt documents this run only and cannot clear a scheduled failure.
"""
import argparse
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import national


def receipt(code, raw, result):
    update = result.get("lastUpdate")
    unchanged = (result.get("result") == "unchanged" or (
        result.get("result") == "published" and update == {"added": 0, "removed": 0, "changed": 0}))
    if result.get("lastError") or not result.get("checkedAt") or not unchanged:
        raise ValueError(f"{code}: inspect comparison before publishing a receipt: {str(result)[:260]}")
    return {"checkedAt": result["checkedAt"], "records": len(json.loads(raw)["records"]),
            "snapshotSha256": hashlib.sha256(raw).hexdigest(), "result": "unchanged"}


def check(code):
    with tempfile.TemporaryDirectory() as work:
        root = Path(work)
        path = Path(f"data/eu/official/{code.lower()}.json")
        files = [path, Path("src/lib/national-sources.mjs"), Path("scripts/freshness/national.py"),
                 Path("data/eu/review/notices.json"), *Path("scripts/eu/official").glob("*.py")]
        for item in files:
            (root / item).parent.mkdir(exist_ok=True, parents=True)
            shutil.copyfile(item, root / item)
        raw = (root / path).read_bytes()
        program = ('import sys, json; sys.path.insert(0,"scripts/freshness"); import national; '
                   'print(json.dumps(national.check(sys.argv[1])))')
        out = subprocess.check_output([sys.executable, "-B", "-c", program, code], cwd=work, text=True)
        return receipt(code, raw, json.loads(out))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("codes", nargs="+", type=str.upper, choices=sorted(national.PUBLISH | national.COMPARE.keys()))
    codes = list(dict.fromkeys(parser.parse_args().codes))
    with ThreadPoolExecutor(max_workers=3) as pool:
        results = dict(zip(codes, pool.map(check, codes)))
    print(json.dumps(results, indent=2))
