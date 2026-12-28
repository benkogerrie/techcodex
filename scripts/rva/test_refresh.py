"""Offline regression tests. All synthetic changes stay in memory."""
import unittest
from extract import site_legend
from backfill import enrich, save_manifest
from pathlib import Path
from tempfile import TemporaryDirectory
from check_live import matches
from unittest.mock import patch
from refresh import compare, previous, read, DATA
from source import snapshot, index, statuses, SUSPENDED, WITHDRAWN
import json

class Refresh(unittest.TestCase):
    def test_site_legend(self):
        examples = {"A": "Road 4 1948 RJ Beverwijk The Netherlands",
                    "B": "2984BM Ridderkerk Nederland",
                    "C": "", "D": "1948 RJ Beverwijk 2984 BM Ridderkerk",
                    "E": "1948 RJ Beverw…", "F": "Unknown"}
        self.assertEqual(site_legend(examples, dict.fromkeys(examples, 1)),
                         [["A", "1948 RJ Beverwijk", 1], ["B", "2984 BM Ridderkerk", 1]])
    def test_mobile_and_compound_keys(self):
        examples = {"A": "Op locatie bij de klant", "B": "Mobile laboratory",
                    "C": "A road 1 NL-3046 NC Rotterdam, The Netherlands",
                    "D": "On-site except certain methods", "E F": "Op locatie",
                    "E": "Somewhere 1011 AA Amsterdam", "G*": "Mobile lab"}
        self.assertEqual(site_legend(examples,dict.fromkeys(examples,2)), [
            ["A","Op locatie bij de klant",2,"on_site"], ["B","Mobile laboratory",2,"mobile"],
            ["C","3046 NC Rotterdam",2]])
    def test_backfill_requires_original_edition_and_rows(self):
        doc=dict(reg='I999', lang='NL', sha256='same', pages=3)
        row=[2,['Code','Locatie'],['1','A'],'',[]]
        source=dict(doc, rows=[row], siteLegend=[['A','1234 AA Eerste',1]], siteMerged=[0])
        path=Path('I999-NL.pdf')
        with patch('backfill.extract',return_value=source):
            saved=enrich(path,doc,[[1,[],[],'',['term']],row])
            self.assertEqual(saved['siteLegend'],source['siteLegend'])
            self.assertEqual(saved['siteMerged'],[0])
            for change in [dict(sha256='other'),dict(reg='I998'),dict(lang='EN'),dict(pages=2)]:
                with self.assertRaises(ValueError):enrich(path,{**doc,**change},[row])
            with self.assertRaises(ValueError):enrich(path,doc,[])
    def test_backfill_is_atomic_and_changes_only_evidence(self):
        with TemporaryDirectory() as folder:
            path=Path(folder)/'manifest.json'
            doc=dict(reg='I999',lang='NL',pages=3,sha256='same')
            old=dict(documents=[doc],parts=[['part-000.gz','unchanged']])
            path.write_text(json.dumps(old))
            new=dict(doc,siteLegend=[['A','1234 AA Eerste',1]],siteMerged=[])
            with self.assertRaises(ValueError):save_manifest(path,old,[])
            with self.assertRaises(ValueError):save_manifest(path,old,[dict(new,pages=4)])
            self.assertEqual(read(path),old)
            save_manifest(path,old,[new.copy()])
            self.assertEqual(read(path),dict(old,documents=[dict(doc,siteLegend=new['siteLegend'])]))
            with self.assertRaises(ValueError):save_manifest(path,old,[new.copy()])
    def setUp(self):
        self.old = dict(registration_number='L999',organization_name='Example',rva_detail_url='https://www.rva.nl/alle-geaccrediteerden/l999/',status_events=[],scope_pdf_urls=[{'lang':'NL'}])
    def test_production_contract(self):
        for size in (0,1,51):
            history=[{"registration":str(i)} for i in range(size)]
            summary=dict(checkedAt="today",recent=min(50,size))
            feed=dict(summary,changes=history)
            dataset=dict(summary,recent=history[:50])
            self.assertTrue(matches(summary,history,feed,dataset))
            self.assertFalse(matches(summary,history,feed,dict(dataset,checkedAt="yesterday")))
            self.assertFalse(matches(summary,history,feed,dict(dataset,recent=history[:50]+[{}])))
    def test_baseline(self):
        reg=read(DATA/'register.json')
        data=previous(DATA)
        self.assertEqual(compare(reg,reg,data,data,'now'),[])
        self.assertEqual(len(data),sum(len(r['scope_pdf_urls']) for r in reg))
    def test_new(self):
        self.assertEqual(compare([], [self.old], {}, {}, 'now')[0]['kind'],'new_registration')
    def test_notices(self):
        for label,kind in [(SUSPENDED,'suspension'),(WITHDRAWN,'withdrawal')]:
            for extent in ['Gehele scope','Deel van de scope']:
                changed=dict(self.old,status_events=[dict(label=label,lines=[extent])])
                result=compare([self.old],[changed],{},{},'now')
                self.assertEqual((result[0]['kind'],result[0]['after']), (kind,[extent]))
                self.assertFalse(compare([changed],[changed],{},{},'later'))
                self.assertEqual(compare([changed],[self.old],{},{},'later')[0]['kind'],kind+'_notice_removed')
    def test_rows(self):
        def doc(sha,value):
            return {('L999','NL'):({'sha256':sha,'url':'scope'},[[1,[],[value],'',[]]])}
        before=doc('a','method 1')
        event=compare([self.old],[self.old],before,doc('b','method 2'),'now')[0]
        self.assertEqual((event['kind'],event['added'],event['removed']),('scope_change',1,1))
        self.assertEqual(compare([self.old],[self.old],before,doc('c','method 1'),'now')[0]['kind'],'document_revision')
    def test_missing_is_not_withdrawal(self):
        with patch('source.urls',return_value=set()),patch('source.index',return_value={}),patch('source.statuses',return_value={}):
            with self.assertRaises(ValueError):snapshot([self.old])
    def test_invalid_inputs(self):
        with self.assertRaises(ValueError):statuses(lambda _:b'<html>unavailable</html>')
        with self.assertRaises(ValueError):index(lambda _:json.dumps(dict(current_page=1,max_page=1,posts=[],results_total=1)))

if __name__=='__main__':unittest.main()
