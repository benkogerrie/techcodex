"""Offline publication coverage, delivery failures and evidence expiry."""
import datetime
import json
from unittest import TestCase
from unittest.mock import patch

import candidate
import independent_run


class CandidateEvidence(TestCase):
    def compare(self, member="edition_match", swiss="unchanged", count=253):
        response = dict(result=swiss, note="source", counts=dict(identities=count, reasonsCompared=253))
        with patch.object(candidate, "membership", return_value=(member, "details")), \
                patch.object(candidate.swiss, "check", return_value=response):
            return candidate.compare_publications(lambda url: b"{}")

    def test_partial_agreement_and_review(self):
        for result in (self.compare("unverified"), self.compare(swiss="unverified"), self.compare(count=252)):
            self.assertEqual(result["result"], "unverified")
            self.assertNotIn("checkedAt", result)
        self.assertEqual(self.compare("changed", "unverified")["result"], "changed")
        self.assertEqual(self.compare("unverified", "changed")["result"], "changed")
        match = self.compare()
        self.assertEqual(match["result"], "unchanged")
        self.assertEqual(match["comparison"]["directEchaTable"], "unverified")
        self.assertEqual(match["comparison"]["euCatalogue"], "unavailable")
        self.assertEqual(len(match["comparison"]["publications"]), 6)

    def test_catalogue_is_not_a_source_of_rows(self):
        data = {"id":candidate.DATASET, "catalog":{"id":"echa"},
                "publisher":{"resource":"http://publications.europa.eu/resource/authority/corporate-body/ECHA"},
                "distributions":[{"media_type":name,"access_url":list(link)} for name,link,_ in candidate.EXPECTED]}
        def read(url):
            self.assertEqual(url, candidate.METADATA)
            return json.dumps({"result":data})
        self.assertEqual(candidate.catalog(read), "unchanged")
        data["distributions"][0]["download_url"] = ["https://example.invalid/later"]
        self.assertEqual(candidate.catalog(read), "changed")
        data["catalog"]["id"] = "other"
        self.assertEqual(candidate.catalog(read), "unavailable")

    def test_secondary_timing(self):
        now = datetime.datetime(2026, 12, 28, 12, tzinfo=datetime.timezone.utc)
        original = dict(result="unverified", transientFailuresOnly=True, attemptedAt="2026-12-28T07:00:00Z")
        matched = dict(result="unchanged", checkedAt="2026-12-28T10:00:00Z")
        self.assertFalse(independent_run.due("WORK", dict(original,transientFailuresOnly=False), {}, now))
        self.assertFalse(independent_run.bound("WORK", matched))
        self.assertTrue(independent_run.due("IT", original, matched, now))
        with patch.object(independent_run,"bound",return_value=True):
            self.check_timing(original, matched, now)

    def check_timing(self, original, matched, now):
        for code in independent_run.IDS:
            self.assertTrue(independent_run.due(code, original, {}, now))
            self.assertFalse(independent_run.due(code, original, matched, now))
            self.assertFalse(independent_run.due(code, dict(original, result="changed"), matched, now))
            self.assertTrue(independent_run.due(code, dict(original, attemptedAt="2026-12-28T11:00:00Z"), matched, now))
            self.assertTrue(independent_run.due(code, original, matched, now+datetime.timedelta(days=7)))
