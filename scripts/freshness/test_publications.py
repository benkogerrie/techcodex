"""Offline publication-monitor regression tests. Run with Python unittest."""
import json
import unittest
from unittest.mock import patch

if __package__:
    from . import food_publications as monitor
else:
    import food_publications as monitor


def binding(base, predicate=None, celex=None):
    row = {"base": {"value": base}}
    if predicate:
        row.update(p={"value": monitor.CDM + predicate}, celex={"value": celex})
    return row


class PublicationTest(unittest.TestCase):
    def setUp(self):
        self.baseline = json.loads(monitor.BASELINE.read_text(encoding="utf-8"))
        self.rows = [binding(act) for act in self.baseline]
        reverse = {label: predicate for predicate, label in monitor.RELATIONS.items()}
        for act, pairs in self.baseline.items():
            for relation, linked in pairs.items():
                self.rows.extend(binding(act, reverse[relation], other) for other in linked)

    def report(self, rows, forward=None):
        replies = [{"results": {"bindings": rows}}, {"results": {"bindings": forward or []}}]
        with patch.object(monitor, "fetch", side_effect=replies):
            return monitor.check_publications()

    def test_pinned_publications_have_baseline_links(self):
        self.assertEqual(sorted(self.baseline), monitor.monitored())
        for key in json.loads(monitor.PINS.read_text(encoding="utf-8")):
            item = key.split(":", 1)[1]
            if item.startswith("0"):
                self.assertIn(item, self.baseline["3" + item[1:10]]["consolidatedAs"])
            elif "R(" in item:
                self.assertIn(item, self.baseline[item[:10]]["correctedBy"])

    def test_order_and_duplicates_have_no_effect(self):
        self.assertEqual(self.report(list(reversed(self.rows)) + self.rows[:3])["result"], "unchanged")

    def test_new_and_disappearing_relations(self):
        new = [
            binding("32006R1924", "resource_legal_amends_resource_legal", "32040R1234"),
            binding("32012R1047", "resource_legal_corrects_resource_legal", "32012R1047R(99)"),
            binding("32011R1169", "act_consolidated_based_on_resource_legal", "02011R1169-20400301"),
        ]
        rows = [r for r in self.rows if r.get("celex", {}).get("value") != "32012R1047R(02)"]
        result = self.report(rows + new)
        self.assertEqual(result["result"], "changed")
        self.assertEqual(len(result["added"]), 3)
        self.assertEqual(result["missing"], [("32012R1047", "correctedBy", "32012R1047R(02)")])

    def test_forward_lookup_confirms_an_omitted_edition(self):
        target = "02011R1169-20250401"
        forward = [r for r in self.rows if r.get("celex", {}).get("value") == target]
        self.assertTrue(forward)
        other = [r for r in self.rows if r not in forward]
        self.assertEqual(self.report(other, forward)["result"], "unchanged")
        self.assertEqual(self.report(other)["result"], "changed")

    def test_incomplete_or_unknown_results_are_unverified(self):
        for rows in ([], self.rows[1:], self.rows + [{}], self.rows + [binding("39999R2222")],
                     [self.rows[0]] * monitor.ROW_LIMIT, self.rows + [binding("32011R1169", "unrecognised", "32040R1234")]):
            self.assertEqual(self.report(rows)["result"], "unverified")

    def test_network_failure(self):
        with patch.object(monitor, "fetch", side_effect=TimeoutError()):
            self.assertEqual(monitor.check_publications()["result"], "unverified")


if __name__ == "__main__":
    unittest.main()
