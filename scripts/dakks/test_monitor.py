import unittest
from monitor import compare, due, datetime, vocabulary_delta
from registry import parse
from lxml import html

def entry(status='A',digest='a'):
    return {'reg':'D-PL-12345-01-00','name':'Example','status':status,'detail':'https://www.dakks.de/',
            'files':{'DE':'link'},'digests':{'DE':{'sha':digest}}}

class Monitor(unittest.TestCase):
    def events(self,before,after):
        return [e['kind'] for e in compare({'r':before} if before else {},{'r':after} if after else {},'now')]

    def test_decisions(self):
        for old,new,event in [('A','T','partial_suspension'),('T','R','suspension'),('R','A','active_again'),('A','Z','withdrawal')]:
            self.assertEqual(self.events(entry(old),entry(new)),[event])

    def test_register(self):
        self.assertEqual(self.events(None,entry()),['new_listing'])
        self.assertEqual(self.events(entry(),None),['no_longer_listed'])
        self.assertEqual(self.events(entry(),entry()),[])
        self.assertEqual(self.events(entry(),entry(digest='b')),['scope_document_changed'])
        self.assertEqual(self.events(entry(),dict(entry(),files={},digests={})),['annex_removed'])
        self.assertEqual(self.events(entry(),dict(entry(),files={'DE':'updated'})),['link_changed'])

    def test_vocabulary(self):
        delta=vocabulary_delta({'pages':['wasser boden']},{'pages':['boden legionellen']})
        self.assertEqual(delta,dict(added=1,removed=1,examplesAdded=['legionellen'],examplesRemoved=['wasser']))

    def test_rotation(self):
        day=datetime.date(2026,12,28)
        self.assertFalse(due('DE',day.isoformat(),day))
        self.assertTrue(due('DE',day.isoformat(),day+datetime.timedelta(days=28)))

    def test_reviewed_editions_checked_daily(self):
        from extract import DAILY
        self.assertIn("D-PL-14119-01-02-DE", DAILY)
        today=datetime.date(2026,12,28)
        for key in DAILY:
            self.assertFalse(due(key, today.isoformat(), today))
            self.assertTrue(due(key, today.isoformat(), today+datetime.timedelta(days=1)))

    def test_invalid_source(self):
        with self.assertRaises(ValueError):parse(html.fromstring('<div><div class="mod-as-list-teaser"></div></div>'))

if __name__=='__main__':unittest.main()
