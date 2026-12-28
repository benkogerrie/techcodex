"""Small synthetic fixtures for the public German RIS provider."""
import json
import unittest
from io import BytesIO
from unittest.mock import patch
from zipfile import ZipFile

import bund


class BundChecks(unittest.TestCase):
    def setUp(self):
        self.pin = bund.PINS["BJNR004910015"]
        self.item = {
            "exampleOfWork": {"legislationIdentifier": self.pin["work"]},
            "abbreviation": "BetrSichV", "legislationLegalForce": "InForce",
            "legislationIdentifier": self.pin["edition"],
            "encoding": [{"encodingFormat": "application/zip",
                          "contentUrl": "/v1/legislation/" + self.pin["manifestation"] + ".zip"}],
        }

    def source(self, text="10"):
        buf = BytesIO()
        filename = self.pin["manifestation"] + "/anlage-regelungstext-2.xml"
        ids = "".join(f'<FRBRuri value="https://www.ris.bund.de/{part}"/>'
                      for part in (self.pin["work"], self.pin["edition"], filename))
        with ZipFile(buf, "w") as archive:
            xml = (f'<akomaNtoso xmlns="{bund.AKN[1:-1]}"><act><meta>{ids}</meta>'
                   f'<preface>Anhang 2</preface><mainBody><table><tr><td>12</td></tr></table>'
                   f'<authorialNote>{text}</authorialNote></mainBody></act></akomaNtoso>')
            archive.writestr(filename, xml)
        return buf.getvalue()

    def test_annex_change_in_footnote_detected_and_request_count_bounded(self):
        source = {"decree": "BJNR004910015", "section": "Anhang 2"}
        digest = bund.section_digest(self.source(), self.pin, source["section"])
        calls = []

        def fetch(url):
            calls.append(url)
            if url.endswith(".zip"):
                return self.source("11")
            return json.dumps({"totalItems": 1, "member": [{"item": self.item}]})

        cache = {}
        with patch.dict(self.pin["sections"], {"Anhang 2": digest}):
            self.assertEqual(bund.compare(source, cache, fetch), "changed")
            self.assertEqual(bund.compare(source, cache, fetch), "changed")
        self.assertEqual(len(calls), 2)
        self.assertIn("temporalCoverageFrom", calls[0])
        self.assertIn("temporalCoverageTo", calls[0])

    def test_version_disagreement_and_ambiguous_search(self):
        self.item["legislationIdentifier"] += "/later"

        def reply(_):
            return json.dumps({"totalItems": 1, "member": [{"item": self.item}]})

        source = {"decree": "BJNR004910015", "section": "§ 14"}
        self.assertEqual(bund.compare(source, {}, reply), "changed")
        with self.assertRaises(ValueError):
            bund.edition(self.pin, lambda _: '{"totalItems":2}')
        self.item["legislationLegalForce"] = "OutOfForce"
        with self.assertRaises(ValueError):
            bund.edition(self.pin, reply)

    def test_wrong_document_cannot_pass(self):
        with self.assertRaises(ValueError):
            bund.section_digest(self.source(), self.pin, "Anhang 3")
        with self.assertRaises(ValueError):
            bund.section_digest(self.source(), dict(self.pin, work="other"), "Anhang 2")


if __name__ == "__main__":
    unittest.main()
