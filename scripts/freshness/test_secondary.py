"""Offline regression tests. No network, credentials or writes to project data."""
import json
from pathlib import Path
import unittest
from unittest.mock import patch

import secondary


def changed(data, **updates):
    return json.dumps({**json.loads(data), **updates}).encode()


class IndependentMeasurements(unittest.TestCase):
    def test_exact_snapshot_binding(self):
        for code in secondary.COUNTRIES:
            files = secondary.inputs(Path("."), code)
            pins = secondary.provenance(files)
            for key, (path, raw) in files.items():
                other = secondary.provenance({**files, key: (path, raw + b" ")})
                self.assertNotEqual(pins[key + "Sha256"], other[key + "Sha256"])
            self.assertEqual(len(pins["checkerSha256"]), 64)

    def test_frame_keeps_nested_evidence_and_methods(self):
        for code in secondary.COUNTRIES:
            raw = secondary.inputs(Path("."), code)["snapshot"][1]
            original = secondary.frame(code, raw)
            rows = json.loads(raw)["records"]
            self.assertEqual(original, secondary.frame(code, changed(raw, records=rows[::-1])))
            with self.assertRaises(ValueError):
                secondary.frame(code, changed(raw, records=rows + [rows[0]]))
            method = next(r for r in rows if r["rows"])
            before = method.get("evidence")
            method["evidence"] = "https://example.org/changed"
            self.assertNotEqual(original, secondary.frame(code, changed(raw, records=rows)))
            method["evidence"] = before
            method["rows"] = []
            self.assertNotEqual(original, secondary.frame(code, changed(raw, records=rows)))
            self.assertNotEqual(original, secondary.frame(code, changed(raw, terms="https://example.org/")))

    def test_lasa_only_accepts_consistent_retrieval_dates(self):
        raw = secondary.inputs(Path("."), "LT")["snapshot"][1]
        original = secondary.frame("LT", raw)
        data = json.loads(raw)
        data["attribution"] = data["attribution"][:-10] + "2026-12-29"
        data["checkedAt"] = "2026-12-29T05:30:01Z"
        with self.assertRaises(ValueError):
            secondary.frame("LT", json.dumps(data))
        for row in data["records"]:
            for link in row["officialLinks"]:
                link["checkedAt"] = data["checkedAt"]
        self.assertEqual(original, secondary.frame("LT", json.dumps(data)))
        data["records"][0]["officialLinks"][0]["url"] += "-mismatch"
        self.assertNotEqual(original, secondary.frame("LT", json.dumps(data)))

    def test_holder_check_cannot_be_omitted(self):
        with patch.object(secondary, "run", return_value=b"") as run:
            report = secondary.measure("FR")
        self.assertEqual(run.call_count, 2)
        self.assertEqual(report["result"], "unverified")
        self.assertNotIn("checkedAt", report)

    def test_changed_candidate_retained_and_unreachable_source_explicit(self):
        path = Path("data/eu/official/it.json")
        raw = path.read_bytes()
        def execute(root, command, timeout):
            if command[0] != "node":
                (root / path).write_bytes(changed(raw, scope="Updated scope"))
        with patch.object(secondary, "run", side_effect=execute):
            report = secondary.measure("IT")
        self.assertEqual(report["result"], "changed")
        self.assertNotEqual(report["frameSha256"], report["candidateFrameSha256"])
        self.assertEqual(raw, path.read_bytes())
        with patch.object(secondary, "run", side_effect=ValueError("HTTP 403")):
            report = secondary.measure("IT")
        self.assertEqual(report["result"], "unverified")
        self.assertNotIn("checkedAt", report)

    def test_noop_importer_cannot_pass(self):
        with patch.object(secondary, "run", return_value=b""):
            result = secondary.measure("IT")
        self.assertEqual(result["result"], "unverified")
        self.assertNotIn("checkedAt", result)
        self.assertIn("no candidate", result["lastError"]["message"])

    def test_coverage_separates_manual_references(self):
        for code, (compared, retained) in {"FR": (99, 21), "IT": (165, 2), "LT": (len(json.loads(Path("data/eu/official/lt.json").read_bytes())["records"]), 0)}.items():
            scope = secondary.coverage(code, secondary.inputs(Path("."), code)["snapshot"][1])
            self.assertEqual(scope["registrationsCompared"], compared)
            self.assertEqual(scope["retainedRegistrations"], retained)


if __name__ == "__main__":
    unittest.main()
