"""Offline publication checks with synthetic data, without third-party files."""
import hashlib
import json
import unittest
from unittest.mock import patch

import svhc_edition as se


class CandidateEdition(unittest.TestCase):
    def test_ineris_requires_one_unambiguous_authority_and_edition(self):
        html = (f'<p>(SVHC) <a href="{se.CHEM}">A</a>. '
                'Depuis le 04/02/26, elle contient désormais 253 "substances"(entrées).</p>')
        self.assertEqual(se.french(html), ("2026-02-04", 253))
        for bad in (html * 2, html.replace(se.CHEM, "https://example.org"),
                    html.replace("04/02/26", "04/02/2099"), html.replace("253", "")):
            with self.assertRaises(ValueError):
                se.french(bad)

    def test_two_norwegian_publications(self):
        first = ('<p>inneholder nå 251 stoffer som er identifisert som SVHC</p>'
                 '<p>Den bromerte flammehemmeren X (EC-nr: 12, CAS-nr: 34) '
                 'ble oppført på lista 5. november 2025. ABC (vPvB).</p>')
        self.assertEqual(se.norwegian_2025(first), [("X", "12", "34", "57e")])
        second = ('<p>inneholder nå 253 stoffer som er identifisert som SVHC</p>'
                  '<h2>Disse stoffene ble oppført på lista den 4. februar 2026:</h2>'
                  '<ul><li>X (EC-nr: 12; CAS-nr: 34)</li><li>Y (EC-nr: -; CAS-nr: -)</li></ul>'
                  '<p>organskade ved gjentatt eksponering, skadelig for reproduksjonen</p>')
        self.assertEqual(se.norwegian(second), [("X", "12", "34", "57f-human-health"), ("Y", "-", "-", "57c")])
        for bad in (second.replace("253", "251"), second.replace("2026", "2025"),
                    second.replace("organskade", "unknown"), second.replace("EC-nr:", "ID:")):
            with self.assertRaises(ValueError):
                se.norwegian(bad)
        with self.assertRaises(ValueError):
            se.norwegian_2025(first.replace("vPvB", "unknown"))

    def test_annex_and_local_pins(self):
        with self.assertRaises(ValueError):
            se.edition(b"{}", lambda url: b"bad")
        with self.assertRaises(ValueError):
            se.check_annex(b"<html>not a PDF</html>", [])
        self.assertFalse(se.check_annex(b"%PDF-1.6 different", []))
        self.assertEqual(len(se.GROUPS), 32)
        self.assertEqual(len(set(se.GROUPS.values())), 32)
        self.assertEqual(se.french_date("28 octobre 2008 Actualisé le 17 décembre 2014"), "2008-10-28")
        self.assertEqual(se.identity(143, "799-990-1", "-"), (("-",), "799-990-1"))
        self.assertEqual(se.identity(193, "1985-01-08", "201-581-5"), (("85-01-8",), "201-581-5"))
        with self.assertRaises(ValueError):
            se.identity(241, "201-279-3", "80-43-4")
        with self.assertRaises(ValueError):
            se.identity(189, "0541-02-06", "208-764-8")

    def test_one_to_one_reconciliation_and_known_date_conflict(self):
        records, rows = [], []
        for i in range(1, 251):
            cas, ec, date = str(1000 + i), str(2000 + i), "1 janvier 2010"
            if i in se.SWAPPED:
                cas, ec = se.SWAPPED[i]
            if i in se.CAS_EXCEPTIONS:
                cas, ec = se.CAS_EXCEPTIONS[i][:2]
            if i == 169:
                cas, ec, date = "50-32-8", "200-028-5", "15 juin 2016"
            rows.append([str(i), cas, ec, date])
            local_cas, local_ec = se.identity(i, cas, ec)
            records.append(dict(id=se.GROUPS.get(i, str(i)),
                                inclusionDate="2016-06-20" if i == 169 else "2010-01-01",
                                casNumber=None if i in se.GROUPS else ", ".join(local_cas),
                                ecNumber=None if i in se.GROUPS else local_ec))
        digest = hashlib.sha256("\n".join(str(i) + "=" + k for i, k in se.GROUPS.items()).encode()).hexdigest()
        with patch.object(se, "GROUP_NAMES_SHA", digest):
            se.reconcile(rows, records)
            for bad in (rows[:-1], [rows[1], *rows[1:]], rows[::-1]):
                with self.assertRaises(ValueError):
                    se.reconcile(bad, records)
            for i, column, value in [(12, 0, "Other"), (169, 3, "14 juin 2016"), (28, 1, "new")]:
                tampered = [r[:] for r in rows]
                tampered[i-1][column] = value
                with self.assertRaises(ValueError):
                    se.reconcile(tampered, records)

    def test_changed_edition_stops_before_historical_crosswalk(self):
        data = json.dumps([{"inclusionDate": "2026-02-04"}]).encode()
        with patch.object(se, "SHA256", hashlib.sha256(data).hexdigest()), patch.object(se, "french", return_value=("2026-02-04", 254)):
            self.assertEqual(se.edition(data, lambda url: b"new")[0], "changed")
