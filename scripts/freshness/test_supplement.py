"""Offline regression fixtures contain no third-party documents."""
import json
import re
import unittest
from unittest.mock import patch, MagicMock
from urllib.parse import urldefrag

import supplement as s


class Supplement(unittest.TestCase):
    def setUp(self):
        self.pins = json.loads(s.PINS.read_bytes())

    def test_independent_german_source_on_timeout_only(self):
        sections = [v for v in self.pins["workplace"]["sources"] if "decree" in v.get("xml", {})]
        self.assertEqual(len(sections), 7)
        for spec in sections:
            src = spec["xml"]
            self.assertIn(src["section"], s.bund.PINS[src["decree"]]["sections"])
        with patch("supplement.bund.compare",return_value="unchanged") as backup:
            with patch("supplement.fetch",side_effect=s.requests.ConnectTimeout()):
                self.assertEqual(s.structured(spec, {})["result"], "unchanged")
            with patch("supplement.fetch",side_effect=s.Incomplete("HTTP 403")):
                self.assertEqual(s.guarded(s.structured,spec,{})["result"], "unverified")
            with patch("supplement.fetch",return_value=b"data"), patch("supplement.german_signature",return_value="changed"):
                self.assertEqual(s.structured(spec,{})["result"], "changed")
            self.assertEqual(backup.call_count, 1)
        for error in (RuntimeError("encrypted"), s.zlib.error("corrupt"), EOFError()):
            with patch("supplement.fetch", side_effect=s.requests.ConnectTimeout()), patch("supplement.bund.compare", side_effect=error):
                self.assertEqual(s.guarded(s.structured, spec, {})["result"], "unverified")

    def test_inventory(self):
        policies = json.loads((s.ROOT / "data/eu/policies.json").read_bytes())
        expected = {code for code, (mode, *_) in policies.items() if mode == "directory" and
                    not (s.IE.parent / (code.lower() + ".json")).is_file()}
        self.assertEqual(set(s.DIRECTORIES), expected)
        self.assertEqual(self.pins["ireland"]["records"], s.signature(json.loads(s.IE.read_bytes())["records"]))
        self.assertIn(self.pins["luxembourg"]["url"], (s.ROOT / "src/lib/register-coverage.mjs").read_text())
        module = s.INSPECTIONS.read_text()
        self.assertEqual(s.sha(module.encode()), self.pins["workplace"]["moduleSha256"])
        base = re.search(r'const germanLaw = "([^"]+)"', module)[1]
        urls = {urldefrag(url)[0] for url in re.findall(r'https://[^"]+', module)
                if url != base and not url.startswith("https://techcodex.org/")}
        urls.update(base + suffix for suffix in re.findall(r'germanLaw \+ "([^"]+)"', module))
        urls = {("https://publications.europa.eu/resource/celex/" + u.split("CELEX:")[1])
                if "CELEX:" in u else u for u in urls}
        urls.update(["https://wetten.overheid.nl/BWBR0008498/", "https://wetten.overheid.nl/BWBR0041297/"])
        self.assertCountEqual([p["url"] for p in self.pins["workplace"]["sources"]], urls)

    def test_missing_page_and_future_are_unverified(self):
        for result in (s.guarded(s.content, b"<title>blocked</title>", {"selector": "main"}),
                       s.guarded(s.past, "2099-01-02", "%Y-%m-%d"),
                       s.guarded(s.past, "2024-02-31", "%Y-%m-%d")):
            self.assertEqual(result["result"], "unverified")
            self.assertNotIn("checkedAt", result)
            self.assertTrue(result["attemptedAt"].endswith("Z"))

    def test_ignores_page_chrome_but_checks_content_and_legal_target(self):
        spec = {"selector": "main", "minimum": 3, "marker": "Rule"}
        html = b'<main><nav>today</nav>Rule 1<a href="https://wetten.overheid.nl/a">Law</a></main>'
        sig = s.content(html, spec)
        self.assertEqual(sig, s.content(html.replace(b"today", b"tomorrow"), spec))
        self.assertNotEqual(sig, s.content(html.replace(b"1", b"2"), spec))
        self.assertNotEqual(sig, s.content(html.replace(b"/a", b"/b"), spec))

    def test_dutch_current_edition_and_article_change(self):
        spec = {"marker": "BWBR0008498", "articles": ["3.4"]}
        source = ('<html><title>BWBR0008498</title><h2>Geldend van 01-02-2020 t/m heden</h2>'
                  '<div id="H_Artikel3.4" class="artikel"><div class="article__header">Actions</div>'
                  '<p>Illustrative article for a current edition. Verify this text.</p></div></html>')
        signature = s.dutch_articles(source, spec)
        self.assertEqual(signature, s.dutch_articles(source.replace("Actions", "New actions"), spec))
        self.assertNotEqual(signature, s.dutch_articles(source.replace("Verify", "Amend"), spec))
        for rejected in (source.replace("heden", "01-01-2025"), source.replace("2020", "2099"),
                         source.replace("3.4", "3.6")):
            self.assertEqual(s.guarded(s.dutch_articles, rejected, spec)["result"], "unverified")

    def test_bwb_identity_dates_and_full_provisions(self):
        spec = {"id": "BWBR0008498", "articles": ["3.4"]}
        uri = "http://wetten.overheid.nl/id/BWBR0008498/2021-01-01/0"
        url = ("https://repository.officiele-overheidspublicaties.nl/bwb/BWBR0008498/"
               "2021-01-01_0/xml/BWBR0008498_2021-01-01_0.xml")
        source = (f"<sru><numberOfRecords>1</numberOfRecords><identifier>BWBR0008498</identifier>"
                  f"<toestand>{uri}</toestand><locatie_toestand>{url}</locatie_toestand>"
                  "<geldigheidsperiode_startdatum>2021-01-01</geldigheidsperiode_startdatum>"
                  "<geldigheidsperiode_einddatum>9999-12-31</geldigheidsperiode_einddatum></sru>")
        today = s.date(2026, 12, 28)
        self.assertEqual(s.bwb_version(source, spec["id"], today), (uri, url))
        for bad in (source.replace("9999", "2022"), source.replace("repository.", "other."),
                    source.replace("BWBR0008498", "BWBR1111111")):
            with self.assertRaises(s.Incomplete):
                s.bwb_version(bad, spec["id"], today)
        text = (f'<toestand bwb-id="BWBR0008498" bwb-ng-vast-deel="{uri}">'
                '<artikel status="goed"><kop><nr>3.4</nr></kop>'
                '<lid>Illustrative provision with an interval of 12 months.</lid></artikel></toestand>')
        self.assertNotEqual(s.bwb_signature(text, spec, uri), s.bwb_signature(text.replace("12 months", "10 months"), spec, uri))
        with self.assertRaises(s.Incomplete):
            s.bwb_signature(text.replace("3.4", "3.5"), spec, uri)

    def test_official_zip_compares_the_designated_section(self):
        source = {"decree": "BJNR0000", "section": "§ 4"}
        def digest(paragraph, builddate="20251201090000"):
            buf = s.BytesIO()
            with s.ZipFile(buf, "w") as archive:
                archive.writestr("BJNR0000.xml", (
                    f'<dokumente doknr="BJNR0000"><norm builddate="{builddate}">'
                    '<metadaten><enbez>§ 4</enbez></metadaten>'
                    f'<textdaten><text><Content>{paragraph}</Content></text></textdaten></norm></dokumente>'))
            return s.german_signature(buf.getvalue(), source)
        self.assertEqual(digest("12 months"), digest("12 months", "20251201091000"))
        self.assertNotEqual(digest("12 months"), digest("18 months"))
        with self.assertRaises(s.Incomplete):
            digest("12 months", "20991201090000")
        source["section"] = "§ 5"
        with self.assertRaises(s.Incomplete):
            digest("12 months")

    def test_partial_outage_does_not_hide_changed_publication(self):
        pins = self.pins["workplace"]
        pins["sources"] = pins["sources"][:2]
        def compare(p):
            if p["id"] == pins["sources"][0]["id"]:
                raise s.Incomplete("HTTP 403")
            return s.report("changed", "Change")
        with patch.object(s, "publication", compare):
            result = s.workplace(pins)
        self.assertEqual(result["result"], "changed")
        self.assertEqual(result["counts"], {"changed": 1, "unverified": 1})
        self.assertIn("Unverified", result["note"])

    def test_ea_profile_alone_is_not_evidence(self):
        body = {"country": "COUNTRY", "acronym": "AA", "official_name": "Agency",
                "ea_annuaire_url": "https://example.org/a", "country_iso2": "AT",
                "ea_annuaire_post_id": 123, "ea_mla_scopes": [{"scope": "Testing", "cab_database_url": "old"}]}
        card = s.page('<div class="ea-members-header"><h5>COUNTRY</h5><h4>AA</h4><h5>Agency</h5></div>'
                      '<div class="ea-members-scope"><a href="old">Testing</a></div>')
        with patch.object(s, "fetch", return_value=b'<title>COUNTRY</title><article class="annuaire" id="post-987"/>'):
            self.assertEqual(s.guarded(s.directory, body, [], {})["result"], "unverified")
            self.assertEqual(s.guarded(s.directory, body, [card, card], {})["result"], "unverified")
            self.assertEqual(s.directory(body, [card], {})["result"], "unchanged")
            card.a["href"] = "new"
            self.assertEqual(s.directory(body, [card], {})["result"], "changed")

    def test_inab_old_pdf_still_online_but_replaced_in_index(self):
        record = {"reg": "123T", "link": "https://www.inab.ie/a", "evidence": "https://www.inab.ie/old.pdf"}
        row = ['<a href="/a">A</a>', "note", "city", '<a href="/new.pdf">123T Scope</a>', ""]
        grid = s.index_rows(("var gridData = " + json.dumps([row]) + ";").encode())
        with patch.object(s, "fetch") as network:
            self.assertEqual(s.sample(record, grid, {}), "changed")
            network.assert_not_called()
        self.assertEqual(s.guarded(s.sample, record, grid * 2, {})["result"], "unverified")

    def test_retired_echa_table_cannot_renew_the_clock(self):
        after = s.datetime(2027, 1, 15, tzinfo=s.timezone.utc)
        with patch.object(s, "now", return_value=after), patch.object(s, "fetch") as network:
            result = s.guarded(s.echa)
            self.assertEqual(result["result"], "unverified")
            self.assertNotIn("checkedAt", result)
            self.assertIn("ECHA CHEM", result["note"])
            network.assert_not_called()

    def test_echa_equal_total_does_not_verify_partial_rows(self):
        item = {"name": "A", "ecNumber": None, "casNumber": None, "inclusionDate": "2021-01-01",
                "reasons": [{"label": "reason"}], "decision": "decision"}
        table = ('Showing 1 - 1 of 1 results<table><tbody class="table-data"><tr>'
                 '<td><a class="substanceNameLink">A</a></td><td>-</td><td>-</td>'
                 '<td>01-Jan-2021</td><td>reason</td><td>decision</td></tr></tbody></table>')
        self.assertEqual(s.echa_table(table, [item])["result"], "unchanged")
        self.assertEqual(s.echa_table(table.replace("reason", "other"), [item])["result"], "changed")
        half = table.replace("of 1", "of 2")
        self.assertEqual(s.guarded(s.echa_table, half, [item, dict(item, name="B")])["result"], "unverified")
        self.assertEqual(s.guarded(s.echa_table, "<html>denied</html>", [item])["result"], "unverified")

    @patch.object(s.time, "sleep")
    @patch.object(s.requests, "get")
    def test_no_following_unrelated_domains_or_auth_challenges(self, get, sleep):
        response = MagicMock(is_redirect=True, headers={"Location": "https://example.org/private"})
        get.return_value.__enter__.return_value = response
        result = s.guarded(s.fetch, s.ECHA)
        self.assertEqual(result["result"], "unverified")
        self.assertEqual(get.call_count, 1)
        response.is_redirect = False
        response.status_code = 403
        self.assertIn("HTTP 403", s.guarded(s.fetch, s.ECHA)["note"])
        self.assertEqual(get.call_count, 2)


if __name__ == "__main__":
    unittest.main()
