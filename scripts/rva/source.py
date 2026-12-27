"""Public RvA snapshot with an independent register/status reconciliation."""
import json, re, subprocess, time
from concurrent.futures import ThreadPoolExecutor
from html import unescape
from lxml import html
from xml.etree import ElementTree

BASE = 'https://www.rva.nl'
LIST = BASE + '/alle-geaccrediteerden/'
SEARCH = BASE + '/wp-json/rva/search-org?page='
STATUS = BASE + '/schorsingen-en-intrekkingen/'
MAP = BASE + '/scopes-sitemap.xml'
PREFIX = BASE + '/wp-content/uploads/scopes_files/home/rva-ftp/'
SUSPENDED = 'Schorsingen'
WITHDRAWN = 'Intrekkingen'

def require(test, message):
    if not test:
        raise ValueError(message)

def fetch(url):
    require(url.startswith(BASE+'/'), 'Unexpected host')
    time.sleep(.35)
    return subprocess.check_output(['curl','-fsS','--connect-timeout','12','--max-time','55',
        '--max-filesize','30000000','--retry','3','--retry-all-errors','--retry-delay','4',
        '--header','Cache-Control: no-cache','--user-agent','TechCodex/0.5 (+https://techcodex.org/about)',url])

def clean(s):
    return ' '.join(unescape(s or '').split())

def text(node, xpath):
    return clean(node.xpath('string('+xpath+')'))

def urls(get):
    xml=ElementTree.fromstring(get(MAP))
    items=[x.text for x in xml.findall('.//{*}loc') if x.text not in [LIST,BASE+'/en/alle-geaccrediteerden/']]
    require(items and len(set(items))==len(items) and all(re.fullmatch(re.escape(LIST)+r'[A-Za-z0-9_-]+/',s) for s in items),'Unexpected sitemap')
    return set(items)

def index(get):
    first=json.loads(get(SEARCH+'1'))
    n=int(first['max_page'])
    require(0<n<200,'Unexpected pagination')
    posts=[]
    for i in range(1,n+1):
        block=first if i==1 else json.loads(get(SEARCH+str(i)))
        require(int(block['current_page'])==i and block['results_total']==first['results_total'],'Search changed during scan')
        posts.extend(block['posts'])
    require(len(posts)==int(first['results_total'])==len({p['id'] for p in posts}), 'Missing or duplicate registrations')
    return {p['id']:p for p in posts}

def statuses(get):
    doc=html.fromstring(get(STATUS).decode('utf8'))
    result={}
    for label in [SUSPENDED,WITHDRAWN]:
        section=doc.xpath('//h2[normalize-space(.)=$title]',title=label)
        require(len(section)==1,'Missing status heading '+label)
        table=section[0].xpath('following-sibling::*[1][@role="table"]')
        require(len(table)==1,'Unrecognised status table '+label)
        for row in table[0].xpath('.//*[@role="row"][not(.//*[@role="columnheader"])]'):
            reg=text(row,'.//a')
            link=text(row,'.//a/@href')
            date=text(row,'.//*[@class="suspension__date"]//span')
            info=text(row,'.//*[@class="suspension__info"]')
            require(reg and date and info and link.startswith(LIST), 'Unrecognised status row')
            result.setdefault(reg,[]).append((label,link,date,info))
    return result

def detail(url,get):
    doc=html.fromstring(get(url).decode('utf8'))
    reg=text(doc,'//*[@class="scope__number"]')
    name=text(doc,'//*[@class="scope__title"]')
    require(re.fullmatch('[A-Z][0-9]{3,5}',reg) and name,'Bad registration at '+url)
    events=[]
    discipline=''
    for node in doc.xpath('//*[@class="scope__subtitle"]'):
        label=clean(node.text_content())
        part=node.getnext()
        if label=='Discipline':
            discipline=clean(part.text_content())
        if label in [SUSPENDED,WITHDRAWN,'Verlengd']:
            lines=[clean(p.text_content()) for p in part.xpath('.//p') if clean(p.text_content())]
            events.append(dict(label=label,lines=lines or [clean(part.text_content())]))
    require(discipline,'Missing discipline '+reg)
    links=[]
    for a in doc.xpath('//a[@data-lang and contains(@href,"/scopes_files/")]'):
        lang=a.get('data-lang')
        url_pdf=a.get('href').split('?')[0]
        require(lang in ('NL','EN') and url_pdf==PREFIX+reg+('-scn.pdf' if lang=='NL' else '-sce.pdf'),'Unexpected PDF '+reg)
        links.append(dict(lang=lang,url_without_cache_buster=url_pdf))
    require(len({p['lang'] for p in links})==len(links),'Duplicate PDF '+reg)
    return dict(registration_number=reg,organization_name=name,rva_detail_url=url,
        discipline=discipline,postal_code_city=text(doc,'//*[@class="org-data__adress"]'),
        scope_pdf_urls=sorted(links,key=lambda x:x['lang'],reverse=True),status_events=events)

def labels(r):
    return {e['label'] for e in r['status_events']}

def snapshot(previous,get=fetch):
    links=urls(get)
    posts=index(get)
    states=statuses(get)
    known={r['registration_number']:r for r in previous}
    targets={k:p['url'] for k,p in posts.items()}
    for key,rows in states.items():
        for _,url,_,_ in rows:
            require(targets.setdefault(key,url)==url,'Conflicting detail URLs '+key)
    require(set(targets.values())==links and len(targets)==len(links),'Sitemap, search and status list disagree')
    require(len(posts)>=sum(bool(r['scope_pdf_urls']) for r in previous)*.95,'Abrupt drop in coverage')
    for key in known.keys()-targets.keys():
        require(WITHDRAWN in labels(known[key]) and not known[key]['scope_pdf_urls'],'Missing registration without withdrawal '+key)
    def resolve(key):
        p=posts.get(key)
        prev=known.get(key)
        url=targets[key]
        editions={lang for lang in ('NL','EN') if p and p['scope'+lang]}
        # A current official search entry supplies the identity and language flags.
        # Re-read detail pages for changes, exceptions and all status transitions.
        if (p and prev and key not in states and not prev['status_events']
            and url==prev['rva_detail_url'] and clean(p['title'])==prev['organization_name']
            and clean(p['tag'].split('|')[0]).casefold()==prev['discipline'].casefold()
            and editions=={s['lang'] for s in prev['scope_pdf_urls']}
            and clean(p['tag'].split('|')[-1].split(',')[0]).casefold() in prev['postal_code_city'].casefold()):
            return prev
        r=detail(url,get)
        require(key==r['registration_number'] and editions=={s['lang'] for s in r['scope_pdf_urls']},'Detail mismatch '+key)
        require(editions or WITHDRAWN in labels(r),'Unexpected missing scope '+key)
        require({e[0] for e in states.get(key,[])}==labels(r)&{SUSPENDED,WITHDRAWN},'Status mismatch '+key)
        return r
    with ThreadPoolExecutor(4) as pool:
        return list(pool.map(resolve,sorted(targets)))
