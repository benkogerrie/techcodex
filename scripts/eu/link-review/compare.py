"""Aggregate-only comparison of all eight published LabCoda national accreditation sitemap location lists.

Run python3 -B compare.py [path-to-techcodex] > aggregate.json.
No profiles, linked documents, method descriptions or individual competitor identifiers are saved or opened.
Use the union across languages. Exact means the identifier matches only, independent of status, scope and dates.
"""
import json,gzip,sys,re
from pathlib import Path
from datetime import datetime, timezone
from urllib.parse import parse_qs,urlsplit
from collections import Counter
from sitemaps import load_all,countries

FORMATS={'IT':r'\d{5}_[A-Z]','ES':r'\d+_LE\d+','DE':r'D-PL-\d{5}','PL':r'A[BP]-\d{3,4}',
         'LT':r'(?:Nr\.-)?LA\.\d{2,3}[.-]\d{2,3}(?:-\d+)?','CZ':r'\d{4}(?:\.\d+)?',
         'SK':r'S-\d{3}','FR':r'\d-\d{4,5}'}

def source_rows(root, cc):
    if cc=='DE':
        with gzip.open(root/'dakks/registry.json.gz','rt',encoding='utf-8') as f:
            return json.load(f)
    return json.loads((root/f'eu/official/{cc.lower()}.json').read_text(encoding='utf8'))['records']

def index(cc, rows):
    for r in rows:
        number=r['reg']
        if cc=='DE':
            if not number.startswith('D-PL-'):continue
            if not re.fullmatch(r'D-PL-\d{5}-\d{2}-\d{2}',number):raise ValueError('review DE key')
            number=number[:10]
        elif cc=='IT':
            site=r.get("siteCode") or parse_qs(urlsplit(r["link"]).query).get('classification',[None])[0]
            if not site:continue
            number+='_'+site
        elif cc=='ES':
            number=number.replace('/','_')
        elif cc=='PL':
            number=number.replace(' ','-')
        yield number

def summarize(data, root):
    report={'observedAt':datetime.now(timezone.utc).isoformat(timespec='seconds').replace('+00:00','Z'),
            'source':'https://labcoda.pl/sitemap-accreditation.xml','countries':{}}
    for cc in countries:
        d=data[cc]
        raw=set()
        bylang=Counter()
        for (locale,key),count in d.items():
            if not key or re.fullmatch('page-[0-9]+',key):continue
            if not re.fullmatch(FORMATS[cc],key):
                raise ValueError(cc+' review unexpected sitemap key format')
            raw.add(key)
            bylang[locale]+=count
        keys={v.removeprefix('Nr.-') if cc=='LT' else v for v in raw}
        rows=source_rows(root,cc)
        tc=set(index(cc,rows))
        output={
            'source':f'https://labcoda.pl/sitemap-accreditation-{cc.lower()}.xml',
            'locations':sum(d.values()),
            'navigationLocations':sum(d.values())-sum(bylang.values()),
            'profileLocations':sum(bylang.values()),
            'locales':dict(sorted(bylang.items())),
            'unit':{'IT':'registration and site','DE':'D-PL family prefix only'}.get(cc,'registration'),
            'uniqueKeys':len(keys),'matchingKeys':len(tc&keys),'unmatchedKeys':len(keys-tc)}
        if cc=='DE':
            output['matchingFamiliesWithStatusA']=len(set(index(cc,[r for r in rows if r['status']=='A']))&keys)
        if cc=='PL':
            output['unmatchedAB']=sum(k.startswith('AB-') for k in keys-tc)
            output['unmatchedAP']=sum(k.startswith('AP-') for k in keys-tc)
        if cc=='LT':
            output['normalizedDisplayPrefixes']=sum(k.startswith('Nr.-') for k in raw)
            output['matchingRestricted']=len(keys&{r['reg'] for r in rows if r.get('restricted')})
        if cc=='IT':
            output['distinctNumbersWithoutSite']=len({k.split('_')[0] for k in keys})
            output['extraIfPaddedUncounted']=len(({k.zfill(7) for k in tc}-tc)&keys)
        assert output['uniqueKeys']==output['matchingKeys']+output['unmatchedKeys']
        report['countries'][cc]=output
    report['totals']={label:sum(v[label] for v in report['countries'].values())
                      for label in ('locations','navigationLocations','profileLocations','uniqueKeys','matchingKeys','unmatchedKeys')}
    report['totals']['matchingKeysOutsideDE']=report['totals']['matchingKeys']-report['countries']['DE']['matchingKeys']
    report['limits']=[
        'Count all language versions once per country-specific key. Exclude directories and page-number routes.',
        'The URL key comparison establishes neither validity nor method coverage. No LabCoda profiles were fetched.',
        'DE groups registration suffixes under one D-PL family. Family overlap cannot identify a certificate.',
        'IT requires matching site letter and printed number, preserving leading zeros. Site missing means no match.',
        'LT removes a display prefix Nr.-. ES uses underscore for slash. PL uses a dash for the printed space.',
        'PL compares testing (AB) and calibration (AP) under their own registration prefixes.',
        'TechCodex includes broader populations in some countries and samples in others. Dates can differ.',
    ]
    return report

if __name__=='__main__':
    root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[3]
    print(json.dumps(summarize(load_all(),root/'data'),ensure_ascii=False,indent=2))
