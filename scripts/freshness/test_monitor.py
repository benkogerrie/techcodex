"""Offline regression checks for handoff, failure isolation and source coverage."""
import unittest
import contextlib
import io
from unittest.mock import patch
from pathlib import Path
import tempfile

import monitor
from food import check_editions


class Monitor(unittest.TestCase):
    def test_inventory(self):
        groups = monitor.coverage()
        self.assertEqual(len(groups["feeds"]), 6)
        self.assertEqual(len(groups["progress"]), 5)
        self.assertEqual(len(groups["supplement"]), 13)
        self.assertEqual(len(groups["national"]), 10)
        self.assertEqual(len(groups["laws"] - {"vehicle-safety", "marine-equipment", "standards-atex", "standards-pressure", "inspection-duties-eu"}), 15)
        self.assertNotIn("inspection-duties-national", set().union(*groups.values()))

    def test_failed_comparison(self):
        old = {"result":"unchanged", "checkedAt":"2026-12-27T00:00:00Z"}
        now = "2026-12-28T00:00:00Z"
        for value in ({"result":"unverified", "checkedAt":now}, {"lastError":{"at":now}}, {}):
            failed = monitor.merge(old, value, now)
            self.assertEqual(failed["checkedAt"], old["checkedAt"])
            self.assertEqual(failed["result"], "unverified")
            self.assertEqual(failed["attemptedAt"], now)
            self.assertIn("lastError", failed)
            changed = monitor.merge({**old,"result":"changed"},value,now)
            self.assertEqual(changed["result"], "changed")
            self.assertNotIn("lastError", monitor.merge(changed, {"result":"unchanged"}, now))

    def test_partial_check(self):
        with contextlib.redirect_stderr(io.StringIO()):
            _, results = monitor.run_group({"foo","bar"},lambda: {"foo":{"result":"unchanged"}})
        self.assertEqual([x["result"] for x in results.values()],["unverified"]*2)

    def test_editions(self):
        with tempfile.TemporaryDirectory() as folder:
            missing = check_editions(Path(folder))
            self.assertEqual(missing["result"],"unverified")
            self.assertEqual(len(missing["unreadable"]),60)
        def one_change(key,pin,directory):
            return "different" if key=="NL:32012R1047R(02)" else pin["sha256"]
        with patch("food.editions.check",side_effect=one_change):
            change = check_editions()
            self.assertEqual(change["result"],"changed")
            self.assertEqual(change["different"],["NL:32012R1047R(02)"])

    def test_polish_temporary_paths(self):
        def sample(key, page=2, rows=True):
            path = "https://bip.pca.gov.pl/storage/file/e-accreditations/2026/12/28/" + key*32
            record = {"reg":"AB 342","rows":["Tensile"] if rows else [],"link":path+"/AB%20342.pdf#page="+str(page),
                      "evidence":"https://bip.pca.gov.pl/wykazy-i-archiwa/akredytacje-aktywne/laboratoria-badawcze/AB%20342,podmiot.html"}
            return {"code":"PL","records":[record]}
        self.assertEqual(monitor.national.compare(sample("a"),sample("b"))[2],[])
        self.assertEqual(monitor.national.compare(sample("a"),sample("b",3))[2],["AB 342"])
        self.assertEqual(monitor.national.compare(sample("a"),sample("b",rows=False))[2],["AB 342"])

    def test_changed_country_importers(self):
        paths = "scripts/eu/official/lt.py\nscripts/eu/official/test_fetch_public.py\nscripts/eu/official/it.py\n"
        with patch("monitor.subprocess.check_output", return_value=paths):
            for event in ("push", "pull_request", "schedule", "workflow_dispatch"):
                with patch.dict("monitor.os.environ", {"GITHUB_EVENT_NAME": event}):
                    self.assertEqual(monitor.edited_importers(), ["IT", "LT"] if event in ("push", "pull_request") else [])

    def test_rotation(self):
        self.assertEqual(monitor.national.selection(["fr","FR","LT"], {}),["FR","LT"])
        for bad in ["../fr","DE","--help","NL","GB"]:
            with self.assertRaises(ValueError):
                monitor.national.selection([bad], {})
