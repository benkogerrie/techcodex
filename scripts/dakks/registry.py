"""Public search form and linked DAkkS scope annexes."""
from lxml import html
import requests, re, json, time, gzip, collections
from urllib.parse import urljoin, urlsplit
from pathlib import Path
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
BASE='https://www.dakks.de'
URL=BASE+'/de/akkreditierte-stellen-suche.html'
OUT=Path('data/dakks')
def require(test,why):
    if not test: raise ValueError(why)
def session():
    s=requests.Session()
    s.headers['User-Agent']='TechCodex/0.5 (https://techcodex.org/about)'
    s.mount('https://',HTTPAdapter(max_retries=Retry(total=4,backoff_factor=1.5,status_forcelist=[429,500,502,503,504])))
    return s
def clean(s):return ' '.join(s.split())
def parse(d):
    rows=[]
    for item in d.xpath('//div[@class="mod-as-list-teaser"]'):
        def field(name):
            return clean(item.xpath('string(.//*[@class="mod-as-list-teaser__'+name+'"])'))
        path=item.xpath('string(.//h3/a/@href)')
        reg=path.split('id=')[-1]
        name=field('headline')
        info=field('meta')
        require(re.fullmatch('[A-Z0-9-]{8,40}',reg) and name and reg in info,repr((path,info)))
        require(not any('Internal Server Error' in v for v in [name,info,field('description'),field('category')]),reg)
        require(path=='/de/akkreditierte-stelle.html?id='+reg,reg)
        files={}
        for a in item.xpath('.//a[contains(@href,"/as/pdf/")]'):
            link=urljoin(BASE,a.get('href'))
            require(link.startswith(BASE+'/files/data/as/pdf/') and urlsplit(link).path.lower().endswith('.pdf'),link)
            lang=clean(a.text_content()).split('|')[-1].strip()
            filename=urlsplit(link).path.split('/')[-1]
            edition={reg+'.pdf':'DE',reg+'e.pdf':'EN'}.get(filename)
            if '500 Internal' in lang:lang=edition
            require(edition and edition==lang,filename)
            require(lang in ('DE','EN') and lang not in files,repr((lang,link)))
            files[lang]=link
        rows.append(dict(reg=reg,name=name,address=field('description'),category=field('category'),
            detail=urljoin(BASE,path),meta=info.split('|',1)[-1].strip(),files=files))
    return rows

def search(status='all', *, totals_only=False):
    s=session()
    res=s.get(URL,timeout=60)
    res.raise_for_status()
    form=html.fromstring(res.content.decode()).xpath('//form[@id="as-search-form"]')[0]
    form.fields['as_search_status']=status
    res=s.post(URL,data=form.form_values()+[('as_submit','Suche starten')],headers={'Origin':BASE,'Referer':URL},timeout=60)
    res.raise_for_status()
    root=res.url
    d=html.fromstring(res.content.decode())
    total=int(re.search(r'Treffer:\s*(\d+)',d.text_content())[1])
    counts={a.get('for')[-1]:int(re.search(r'\((\d+)\)',a.text_content())[1]) for a in d.xpath('//label[starts-with(@for,"asstat_")]')}
    first=parse(d)
    print(status,total,counts,len(first),flush=True)
    require(len(first)==min(25,total),'First page')
    if totals_only:
        require(status=='all' and set(counts)==set('ATRZ') and sum(counts.values())==total,'Status totals')
        return counts
    def page(i):
        time.sleep(.28)
        r=s.get(root,params={'page':i},timeout=60)
        r.raise_for_status()
        for attempt in range(4):
            try:
                result=parse(html.fromstring(r.content.decode()))
                require(len(result)==min(25,total-(i-1)*25),'page '+str(i))
                return result
            except ValueError:
                if attempt==3:raise
                time.sleep(2**attempt)
                r=s.get(root,params={'page':i},timeout=60)
                r.raise_for_status()
    from concurrent.futures import ThreadPoolExecutor
    rows=first[:]
    with ThreadPoolExecutor(3) as pool:
        for i,batch in enumerate(pool.map(page,range(2,(total+24)//25+1)),2):
            rows.extend(batch)
            if i%50==0:print('Page',i,len(rows),flush=True)
    require(len(rows)==total==len({r['reg'] for r in rows}),f'Pagination mismatch: {len(rows)} vs {total} unique {len(set(r["reg"] for r in rows))}')
    return rows,counts

def registry():
    # A long mixed-status session can revert to the default active-only
    # filter mid-scan. Read each group directly and reconcile the four
    # independent results with the unfiltered first-page totals.
    counts=search(totals_only=True)
    rows,_=search("A")
    require(len(rows)==counts['A'],'Active total')
    states={}
    for state in ['T','R','Z']:
        subset,_=search(state)
        require(len(subset)==counts.get(state,0),'Status mismatch')
        rows.extend(subset)
        for x in subset:
            require(x['reg'] not in states,'Overlapping status groups')
            states[x['reg']]=state
    require(len({x['reg'] for x in rows})==len(rows)==sum(counts.values()),'Overlapping or missing registration')
    for r in rows:
        r['status']=states.get(r['reg'],'A')
        expected={'A':'Gültig seit','T':'Teilweise ausgesetzt seit','R':'Vollständig ausgesetzt seit','Z':'Zurückgezogen seit'}
        require(r['meta'].startswith(expected[r['status']]),r['reg'])
        require(r['files'] or r['status'] in ['R','Z'],'Missing link '+r['reg'])
    require(collections.Counter(r['status'] for r in rows)==collections.Counter(counts),'Status totals')
    print('Editions',collections.Counter(l for r in rows for l in r['files']),flush=True)
    print('Missing',collections.Counter(r['status'] for r in rows if not r['files']),flush=True)
    return rows
if __name__=='__main__':
    rows=registry()
    OUT.mkdir(exist_ok=True,parents=True)
    (OUT/'registry.json.gz').write_bytes(gzip.compress(json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode(),mtime=0))
