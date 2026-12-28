"""BELAC subject and product entries, FOD Economie. No annex reproduction."""
from refresh import publish,local,requests,HTTPAdapter,Retry,ThreadPoolExecutor
import time, re
from urllib.parse import quote

def get(path,**params):
    if not hasattr(local,'be'):
        local.be=requests.Session()
        local.be.mount('https://',HTTPAdapter(max_retries=Retry(total=4,backoff_factor=2,status_forcelist=[429,500,502,503,504])))
    time.sleep(.45)
    r=local.be.get('https://weblist.economie.fgov.be/api/'+path,params=params,timeout=60)
    r.raise_for_status()
    return r.json()

def collect():
    jobs={}
    for cat in ['callabs','testlabs','medlabs','insp','prodCert','pto','qms','emsCert','emas']:
        page=0
        while True:
            d=get(cat+'/search',page=page,size=100,sort='name')
            if not page: print(cat,d['totalElements'],flush=True)
            for x in d['content']:
                reg=x['certificationNumber'].strip()
                if not reg or '/' in reg:raise ValueError(reg)
                jobs.setdefault(reg,[]).append((cat,x))
            page+=1
            if d['last']:break
    if len(jobs)<350: raise ValueError('Register unexpectedly small')
    def item(reg):
        terms=set()
        for cat,x in jobs[reg]:
            fields=get(cat+'/fields/'+quote(reg,safe=''))
            if not isinstance(fields,dict):raise ValueError(cat+reg)
            for field,items in fields.items():
                for product in items or ['']:
                    row=' · '.join(v.strip() for v in [field,product] if v and v.strip())
                    if row:terms.add(row)
            if not terms and x.get('field'):terms.add(x['field'].strip())
        segment='EMAS' if reg.startswith('BE-V') else reg.split('-')[-1]
        return dict(reg=reg,name=x['name'],city=x.get('municipality') or '',status='Listed',
                    link='https://weblist.economie.fgov.be/nl/belac/'+quote(segment)+'/'+quote(reg),rows=sorted(terms))
    with ThreadPoolExecutor(4) as pool:
        return list(pool.map(item,sorted(jobs)))
if __name__=='__main__':publish(collect(),'be','Source: FOD Economie / BELAC')
