"""Offline publication checks. No external requests or snapshot writes."""
import hashlib
import unittest
from unittest.mock import Mock, patch

import requests

import fr
import it
import lt


def reply(status, body=b"", **headers):
    return Mock(status_code=status, content=body, headers=headers)


@patch("fetch_public.time.sleep")
class PublicationChecks(unittest.TestCase):
    def test_arpa_recovers_from_one_connect_timeout(self, sleep):
        url = it.PUBLIC_CERTIFICATES[-1][-2]
        with patch("requests.get", side_effect=[requests.ConnectTimeout(), reply(200, b"%PDF")]) as get:
            self.assertEqual(it.publisher(url), b"%PDF")
            self.assertEqual(get.call_count, 2)
            self.assertEqual(get.call_args.kwargs["timeout"], (20, 24))
            self.assertFalse(get.call_args.kwargs["allow_redirects"])
        sleep.assert_called_once()

    def test_blocked_or_missing_document_is_not_retried(self, sleep):
        for status in (302, 403, 404, 429, 503):
            headers = {"Retry-After": "60"} if status == 503 else {}
            with self.subTest(status=status), patch("requests.get", return_value=reply(status, **headers)) as get:
                with self.assertRaisesRegex(ValueError, f"HTTP {status}"):
                    it.publisher(it.PUBLIC_CERTIFICATES[-1][-2])
                get.assert_called_once()
        sleep.assert_not_called()

    def test_transport_failure_stops_after_two_attempts(self, sleep):
        with patch("requests.get", side_effect=requests.ConnectTimeout()) as get:
            with self.assertRaisesRegex(RuntimeError, "ConnectTimeout after 2 attempts"):
                it.publisher(it.PUBLIC_CERTIFICATES[-1][-2])
            self.assertEqual(get.call_count, 2)
        sleep.assert_called_once()

    def test_herault_retry_does_not_skip_hash(self, sleep):
        row = dict(link="https://herault.fr/example.pdf", reg="1-0000", sourceKind="document",
                   documentHash=hashlib.sha256(b"%PDF original").hexdigest())
        with patch("requests.get", side_effect=[reply(502), reply(200, b"%PDF new")]) as get:
            with self.assertRaisesRegex(ValueError, "Review changed document"):
                fr.check_holders([row])
            self.assertEqual(get.call_count, 2)

    def test_lithuanian_catalogue_accepts_only_expected_pagination(self, sleep):
        page = reply(200)
        page.json.return_value = {"recordsStart": 50, "draw": 2}
        redirects = [reply(502), reply(302, location=lt.BASE + "accreditation"), page]
        with patch("requests.Session.get", side_effect=redirects) as get:
            with self.assertRaisesRegex(ValueError, "LASA pagination"):
                lt.main()
            self.assertEqual(get.call_count, 3)
            self.assertEqual(get.call_args.args[0], lt.BASE + "rest/accreditation")
            self.assertEqual(get.call_args.kwargs["params"]["start"], 0)
        sleep.assert_called_once()

    def test_lithuanian_catalogue_rejects_changed_target(self, sleep):
        with patch("requests.Session.get", return_value=reply(302, location="https://example.org/")) as get:
            with self.assertRaisesRegex(ValueError, "distribution target"):
                lt.main()
            get.assert_called_once()
            self.assertFalse(get.call_args.kwargs["allow_redirects"])
        sleep.assert_not_called()

    def test_lithuanian_catalogue_dcat_requires_the_same_resource_and_both_urls(self, sleep):
        xml = b'''<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dcat="http://www.w3.org/ns/dcat#">
        <dcat:Dataset rdf:about="https://data.gov.lt/datasets/417/"><dcat:distribution>
        <dcat:Distribution rdf:about="https://data.gov.lt/datasets/417/resource/7371">
        <dcat:accessURL rdf:resource="http://db.nab.lt/ais/accreditation"/>
        <dcat:downloadURL rdf:resource="http://db.nab.lt/ais/accreditation"/>
        </dcat:Distribution></dcat:distribution></dcat:Dataset></rdf:RDF>'''
        session = Mock()
        session.get.side_effect = [reply(500), reply(200, xml)]
        lt.verify_catalogue(session)
        self.assertEqual(session.get.call_args.args[0], "https://data.gov.lt/datasets/417/dcat-ap.rdf")
        for changed in (xml.replace(b"417", b"418", 1), xml.replace(b"7371", b"7372"),
                        xml.replace(b"db.nab.lt", b"example.org", 1), xml.replace(b"downloadURL", b"other")):
            session.get.side_effect = [reply(500), reply(200, changed)]
            with self.assertRaisesRegex(ValueError, "DCAT distribution target"):
                lt.verify_catalogue(session)
        sleep.assert_not_called()

    def test_lithuanian_catalogue_reports_http_failure(self, sleep):
        with patch("requests.Session.get", return_value=reply(503)) as get:
            with self.assertRaisesRegex(ValueError, "data.gov.lt: HTTP 503 on attempt 2"):
                lt.main()
            self.assertEqual(get.call_count, 2)
        sleep.assert_called_once()


if __name__ == "__main__":
    unittest.main()
