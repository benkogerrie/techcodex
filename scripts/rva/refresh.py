"""Reconcile the register and every published language edition before publication."""
import gzip, hashlib, json, os, tempfile, time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo
from extract import extract
from pack import pack, process
from source import snapshot, fetch, labels, require, WITHDRAWN, SUSPENDED, statuses, index

DATA=Path('data/rva')

def save(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')

def read(path):
    return json.loads(path.read_text())

def previous(directory):
    manifest=read(directory/'manifest.json')
    rows=[]
    for name,digest in manifest['parts']:
        raw=(directory/name).read_bytes()
        require(hashlib.sha256(raw).hexdigest()==digest,'Corrupt previous snapshot')
        rows.extend(map(json.loads,gzip.decompress(raw).splitlines()))
    return {(d['reg'],d['lang']):(d,r) for d,r in zip(manifest['documents'],rows,strict=True)}

def edition(key,link,path,old):
    digest=hashlib.sha256(path.read_bytes()).hexdigest()
    if old and old[0]['sha256']==digest:
        return ({**old[0],'url':link['url_without_cache_buster']},old[1])
    doc,rows=process(key,link,path,extract(path))
    require(doc['rows'] and not doc['emptyPages'], 'Unusable PDF '+key)
    return doc,rows

def load_all(register,prior,work):
    def download(pair):
        key,link=pair
        lang=link['lang']
        path=work/(key+'-'+lang+'.pdf')
        url=link['url_without_cache_buster']
        try:
            path.write_bytes(fetch(url))
        except Exception:
            time.sleep(3)
            path.write_bytes(fetch(url+'?time='+str(int(time.time()))))
        return key,link,path
    pairs=[(r['registration_number'],link) for r in register for link in r['scope_pdf_urls']]
    records={}
    with ThreadPoolExecutor(4) as pool:
        for i,(key,link,path) in enumerate(pool.map(download,pairs),1):
            tag=(key,link['lang'])
            records[tag]=edition(key,link,path,prior.get(tag))
            if i%100==0:print('Checked',i,'PDFs',flush=True)
    require(len(records)==len(pairs)>0,'Incomplete editions')
    return records

def row_keys(rows):
    return Counter(' | '.join(filter(None,[*fields,site])) for _,_,fields,site,_ in rows if fields)

def compare(old,new,before,after,stamp):
    changes=[]
    by_key={r['registration_number']:r for r in old}
    for reg in new:
        key=reg['registration_number']
        prev=by_key.get(key,{})
        def emit(kind,**detail):
            changes.append(dict(observed=stamp,registration=key,company=reg['organization_name'],
                source=reg['rva_detail_url'],kind=kind,**detail))
        if not prev and reg['scope_pdf_urls']:
            emit('new_registration')
        elif prev and not prev['scope_pdf_urls'] and reg['scope_pdf_urls']:
            emit('registration_relisted')
        for label,kind in [(SUSPENDED,'suspension'),(WITHDRAWN,'withdrawal'),('Verlengd','extension')]:
            def events(r):
                return sorted(' · '.join(e['lines']) for e in r.get('status_events',[]) if e['label']==label)
            a,b=events(prev),events(reg)
            if a!=b:emit(kind if b else kind+'_notice_removed',before=a,after=b)
        if not prev or not reg['scope_pdf_urls'] or not prev['scope_pdf_urls']:continue
        for lang in ['NL','EN']:
            tag=(key,lang)
            a,b=before.get(tag),after.get(tag)
            if not (a and b):
                if a or b:emit('edition_added' if b else 'edition_removed',language=lang)
                continue
            if a[0]['sha256']==b[0]['sha256']:continue
            left,right=row_keys(a[1]),row_keys(b[1])
            plus,minus=right-left,left-right
            fields=['standard','start','end','extendedUntil','reviewPages']
            diff={f:[a[0].get(f),b[0].get(f)] for f in fields if a[0].get(f)!=b[0].get(f)}
            kind='scope_change' if plus or minus or 'standard' in diff else 'document_revision'
            emit(kind,language=lang,added=sum(plus.values()),removed=sum(minus.values()),
                examplesAdded=list(plus)[:3],examplesRemoved=list(minus)[:3],metadata=diff,
                pdf=b[0]['url'],previousHash=a[0]['sha256'],hash=b[0]['sha256'])
    return changes

def publish(directory,old,register,prior,records,now):
    stamp=now.isoformat(timespec='seconds')
    day=now.astimezone(ZoneInfo('Europe/Amsterdam')).date().isoformat()
    changes=compare(old,register,prior,records,stamp)
    history=read(directory/'changes.json') if (directory/'changes.json').exists() else []
    current=[dict(registration=r['registration_number'],company=r['organization_name'],
        source=r['rva_detail_url'],kind='suspension' if e['label']==SUSPENDED else 'withdrawal',details=e['lines'])
        for r in register for e in r['status_events'] if e['label'] in (SUSPENDED,WITHDRAWN)]
    summary=dict(date=day,checkedAt=stamp,registrations=len(register),withAnnex=sum(bool(r['scope_pdf_urls']) for r in register),
        editions=len(records),newEvents=len(changes),recent=min(len(changes)+len(history),50),notices=current)
    if set(prior)!=set(records) or any(prior[k][0]!=v[0] for k,v in records.items()):
        pack(directory,records.values(),day)
    else:
        manifest=read(directory/'manifest.json')
        manifest['date']=day
        save(directory/'manifest.json',manifest)
    save(directory/'register.json',register)
    save(directory/'changes.json',(changes+history)[:2000])
    save(directory/'summary.json',summary)
    print(day,'registrations:',len(register),'PDFs:',len(records),'new events:',len(changes))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print(f"Checked {len(records)} annexes. [View {len(changes)} new events](https://techcodex.org/modules/nl-rva-scopes/changes)",file=f)

def main():
    old=read(DATA/'register.json')
    prior=previous(DATA)
    register=snapshot(old)
    with tempfile.TemporaryDirectory() as work:
        records=load_all(register,prior,Path(work))
    # Do not publish a mixture of two registry runs.
    require(snapshot(register)==register,'Register changed during scan')
    publish(DATA,old,register,prior,records,datetime.now(timezone.utc))

if __name__=='__main__':main()
