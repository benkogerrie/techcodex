"""Offline checks for Swiss evidence bindings. No publisher documents required."""
import json
import unittest
from unittest.mock import Mock

import swiss_svhc as x


FIRST = "Carcinogenic (Article 57a)"
SECOND = "Mutagenic (Article 57b)"
LINK = "https://example.invalid/decision"


class SwissComparison(unittest.TestCase):
    def setUp(self):
        self.group = dict(id="item", name="Sample", ecNumber="123", casNumber=None,
                          reasons=[x.reason(FIRST)], decisionUrl=LINK,
                          members=[dict(ecNumber="234", casNumber=None)])
        self.sheet = {
            7: ["Sample", "", "123", "-", FIRST + "#" + SECOND, LINK, ""],
            8: ["Member", "", "234", "-", FIRST + "#" + SECOND, LINK, ""],
        }
        self.pin = dict(row=7, memberRows=1, decisionLink="same", additionalReasons=[x.reason(SECOND)])

    def test_inventory(self):
        pins = json.loads(x.PINS.read_bytes())
        self.assertEqual((pins["workbook"]["page"], pins["workbook"]["url"]), (x.WORKBOOK_PAGE, x.WORKBOOK_URL))
        self.assertEqual((pins["report"]["page"], pins["report"]["url"]), (x.REPORT_PAGE, x.REPORT_URL))
        entries = list(pins["entries"].values())
        self.assertEqual(len(entries), 253)
        rows = [p for p in entries if "row" in p]
        self.assertEqual(len(rows), 247)
        self.assertEqual(sorted(i for p in rows for i in range(p["row"], p["row"] + p["memberRows"] + 1)),
                         list(range(7, 499)))
        self.assertEqual(sorted(p["reportEntry"] for p in entries if "reportEntry" in p), list(range(1, 7)))
        extras = [p["additionalReasons"] for p in rows if p.get("additionalReasons")]
        self.assertEqual(len(extras), 37)
        self.assertEqual(sum(map(len, extras)), 59)
        for group in extras:
            self.assertEqual(group, [x.reason(r["label"]) for r in group])
        self.assertEqual(sum("decisionLinkDifference" in p for p in rows), 3)
        self.assertEqual(sum("memberIdentifierDifference" in p for p in entries), 2)

    def test_historical_bindings(self):
        self.assertEqual(list(x.historical(self.group, self.pin, self.sheet)), [7, 8])
        for mutation in (dict(name="sample"), dict(ecNumber=None, casNumber="123"),
                         dict(members=[dict(ecNumber=None, casNumber="234")]),
                         dict(decisionUrl=LINK + "x"), dict(reasons=[x.reason(SECOND)])):
            with self.subTest(mutation=mutation), self.assertRaises(x.Difference):
                x.historical({**self.group, **mutation}, self.pin, self.sheet)
        with self.assertRaises(x.Difference):
            x.historical(self.group, dict(self.pin, additionalReasons=[]), self.sheet)
        self.sheet[8][4] = FIRST
        with self.assertRaises(x.Difference):
            x.historical(self.group, self.pin, self.sheet)

    def test_alias_exact_binding(self):
        key, local, source = x.CASE_PAIR
        self.sheet[7][0] = source
        x.historical(dict(self.group, id=key, name=local), self.pin, self.sheet)
        with self.assertRaises(x.Difference):
            x.historical(dict(self.group, name=local), self.pin, self.sheet)

    def test_reason_scope(self):
        r = x.reason("Sample (Article 57(f) - environment)")
        self.assertEqual(r["article"], "57f-environment")
        with self.assertRaises(x.Difference):
            x.reasons({"reasons": [dict(r, scope="human health")]})
        with self.assertRaises(ValueError):
            x.reason("Unknown (Article 57g)")

    def test_report_row_and_dates(self):
        pages = {2: [(237, 77, "1"), (237, 103, "Sample"), (237, 218, FIRST)],
                 3: [(402, 77, "1"), (402, 225, "123"), (402, 282, "-")]}
        pin = dict(reportEntry=1, reportPage=2, identifierPage=3, decision="number", decided="2024-01-03")
        decisions = {"number": ("2024-01-03", "2024-02-01")}
        record = dict(self.group, members=[], decision="number", inclusionDate="2024-02-01")
        x.recent(record, pin, pages, decisions)
        for mutation in (dict(ecNumber="321"), dict(decision="other"), dict(inclusionDate="2024-02-02")):
            with self.subTest(mutation=mutation), self.assertRaises(x.Difference):
                x.recent({**record, **mutation}, pin, pages, decisions)
        pages[3][0] = (402, 77, "2")
        with self.assertRaises(x.Difference):
            x.recent(record, pin, pages, decisions)

    def test_publication_replacement(self):
        index = ('<main><a href="' + x.WORKBOOK_URL + '">Sheet</a></main>').encode()
        x.catalogued(index, x.WORKBOOK_PAGE, x.WORKBOOK_URL, "workbook")
        fetch = Mock(return_value=index.replace(b"2025", b"2026"))
        self.assertEqual(x.check(fetch)["result"], "changed")
        fetch.assert_called_once_with(x.WORKBOOK_PAGE)
        self.assertEqual(x.compare([], b"PKnew edition", b"%PDF-")["result"], "changed")

    def test_incomplete_is_unverified(self):
        self.assertEqual(x.compare([], b"<html>blocked", b"")["result"], "unverified")
        status = x.check(Mock(side_effect=TimeoutError("do not echo this")))
        self.assertEqual(status["result"], "unverified")
        self.assertNotIn("do not echo this", status["note"])
        self.assertIn("workbook index", status["note"])


if __name__ == "__main__":
    unittest.main()
