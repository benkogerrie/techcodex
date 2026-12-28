import unittest

from recheck import receipt


class Receipt(unittest.TestCase):
    def test_only_successful_zero_diffs_may_receive_a_match_receipt(self):
        raw = b'{"records":[{}]}'
        at = {"checkedAt": "2026-12-28T15:40:00Z"}
        update = dict(added=0, changed=0, removed=0)
        clean = dict(at, result="published", lastUpdate=update)
        check = receipt("LT", raw, clean)
        self.assertEqual(check, receipt("LT", raw, dict(at, result="unchanged")))
        self.assertEqual(check["records"], 1)
        self.assertNotEqual(check, receipt("LT", raw + b' ', clean))
        failed = (dict(at, result="changed"), dict(at, result="unverified"), dict(clean, lastError={"at": "x"}),
                  dict(clean, lastUpdate=dict(update, changed=1)), dict(clean, lastUpdate={}), dict(result="unchanged"))
        for result in failed:
            with self.assertRaises(ValueError):
                receipt("LT", raw, result)
