import requests,time,json,gzip,threading,hashlib,datetime
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
base='https://api2.swedac.se/v2/accreditations'
local=threading.local()
out=Path('data/eu')
out.mkdir(exist_ok=True,parents=True)
def get(path='',**params):
    if not hasattr(local,'s'):
        local.s=requests.Session()
        local.s.mount('https://',HTTPAdapter(max_retries=Retry(total=4,backoff_factor=2,status_forcelist=[429,500,502,503,504])))
    time.sleep(.35)
    r=local.s.get(base+path,params=dict(lang='sv',**params),timeout=80)
    r.raise_for_status()
    return r.json()

def collect():
    acc={}
    for country in get()['aggregations']['countries']:
        offset=0
        while offset<country['docCount']:
            data=get(country=country['key'],limit=100,offset=offset)
            hits=data['hits']
            if not hits or data['totalCount']!=country['docCount']:raise ValueError(country)
            for x in hits:
                reg=str(x['accNo'])
                if not reg.isdigit():raise ValueError(reg)
                acc[reg]=x['orgName']
            offset+=len(hits)
        print(country,offset,flush=True)
    if len(acc)<1100:raise ValueError('Insufficient coverage')
    def item(reg):
        path='/'+reg
        d=get(path)
        rows=get(path+'/scope-rows')
        if not isinstance(rows,list) or str(d['accNo'])!=reg:raise ValueError(reg)
        scopes=set()
        for row in rows:
            vals=[row.get('standardName'),row.get('controlFormName')]+[row.get('level'+str(i)) for i in range(5,16)]+(row.get('requirementDocs') or [])
            scopes.add(' · '.join(str(v) for v in vals if v))
        city=(d.get('postalAddress') or {}).get('city') or ''
        return dict(reg=reg,name=d.get('orgName') or acc[reg],status=d['status'],city=city,rows=sorted(scopes))
    with ThreadPoolExecutor(4) as pool:
        result=[]
        for x in pool.map(item,sorted(acc)):
            result.append(x)
            if len(result)%100==0:print(len(result),flush=True)
    return result

def publish(rows,key='se',attribution='Source: Swedac'):
    path=out/(key+'.json.gz')
    feed=out/('changes.json' if key=='se' else key+'-changes.json')
    old={x['reg']:x for x in json.loads(gzip.decompress(path.read_bytes()))} if path.exists() else {}
    new={x['reg']:x for x in rows}
    if len(new)<.97*len(old) or sum(bool(x['rows']) for x in rows)<len(rows)*(.6 if key=='lv' else .8):raise ValueError('Coverage loss')
    stamp=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
    events=[]
    for reg in sorted(set(old)|set(new)) if old else []:
        a,b=old.get(reg),new.get(reg)
        def emit(kind,**extra):
            events.append(dict(observed=stamp,registration=reg,company=(b or a)['name'],kind=kind,source=(b or a).get('link',base+'/'+reg),**extra))
        if not a:emit('new_listing',status=b['status'])
        elif not b:emit('no_longer_listed')
        else:
            if a['status']!=b['status']:emit('status_changed',before=a['status'],after=b['status'])
            if a['rows']!=b['rows']:
                add=sorted(set(b['rows'])-set(a['rows']))
                sub=sorted(set(a['rows'])-set(b['rows']))
                emit('scope_changed',added=len(add),removed=len(sub),examplesAdded=add[:2],examplesRemoved=sub[:2])
    if len(events)>300:raise ValueError('Check mass changes')
    history=json.loads(feed.read_text())['changes'] if old else []
    summary=dict(checkedAt=stamp,attribution=attribution,registrations=len(rows),withScope=sum(bool(x['rows']) for x in rows),scopes=sum(len(x['rows']) for x in rows),newEvents=len(events))
    print(summary)
    path.write_bytes(gzip.compress(json.dumps(rows,ensure_ascii=False).encode(),mtime=0))
    feed.write_text(json.dumps(dict(**summary,changes=events+history),ensure_ascii=False))
if __name__=='__main__':publish(collect())
