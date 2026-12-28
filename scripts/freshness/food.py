"""Recompare the reviewed publications, preserving language and edition.
New acts and corrigenda are a separate comparison (food_publications.py).
"""
import argparse
import importlib.util
import json
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError

spec = importlib.util.spec_from_file_location("editions", Path(__file__).resolve().parents[1] / "check-food.py")
editions = importlib.util.module_from_spec(spec)
spec.loader.exec_module(editions)


def check_editions(directory=None):
    pins = json.loads(editions.PINS.read_text(encoding="utf-8"))
    if not pins:
        raise ValueError("No reviewed editions")

    def verify(key):
        for attempt in range(2):
            try:
                digest = editions.check(key, pins[key], directory)
                return "match" if digest == pins[key]["sha256"] else "changed"
            except Exception as exc:
                if directory or attempt or isinstance(exc, HTTPError) and exc.code not in (408, 429, 500, 502, 503, 504):
                    return str(exc)[:96]
                time.sleep(4)

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = dict(zip(pins, pool.map(verify, pins)))
    changed = [key for key, value in results.items() if value == "changed"]
    failed = {key: value for key, value in results.items() if value not in ("changed", "match")}
    note = [f"{len(pins)-len(changed)-len(failed)}/{len(pins)} language editions matched the reviewed text or PDF."]
    if changed:
        note.append("Review " + ", ".join(changed))
    if failed:
        note.append("Unavailable " + ", ".join(failed))
    return {"result": "changed" if changed else "unverified" if failed else "unchanged",
            "note": " ".join(note)[:600], "editions": len(pins),
            "different": changed, "unreadable": failed}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--offline", type=Path)
    print(json.dumps(check_editions(parser.parse_args().offline)))
