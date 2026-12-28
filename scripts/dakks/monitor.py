"""Generate events only after an internally consistent scan."""
from extract import *
from registry import registry
import sys

def compare(before,after,stamp,deltas=None):
    events=[]
    for reg in sorted(before.keys()|after.keys()):
        old=before.get(reg)
        new=after.get(reg)
        row=new or old
        def event(kind,**details):
            events.append(dict(observed=stamp,registration=reg,company=row['name'],source=row['detail'],kind=kind,registerInfo=row.get('meta'),**details))
        if not new:
            event('no_longer_listed',previous=old['status'])
            continue
        if not old:event('new_listing',status=new['status'])
        if (not old or old['status']!=new['status']) and (old or new['status']!='A'):
            event(dict(T='partial_suspension',R='suspension',Z='withdrawal',A='active_again')[new['status']],
                  previous=old and old['status'],status=new['status'])
        if not old:continue
        if old.get('meta')!=new.get('meta') and old['status']==new['status']:
            event('register_date_changed',before=old.get('meta'),after=new.get('meta'))
        for lang in sorted(set(old['files'])|set(new['files'])):
            a=old['digests'].get(lang)
            b=new['digests'].get(lang)
            if a!=b or old['files'].get(lang)!=new['files'].get(lang):
                kind=('annex_removed' if lang not in new['files'] else 'annex_unavailable' if not b else
                      'annex_added' if not a else 'scope_document_changed' if a['sha']!=b['sha'] else 'link_changed')
                event(kind,language=lang,before=a,after=b,url=new['files'].get(lang),**(deltas or {}).get(reg+'-'+lang,{}))
    return events

def apply_holds(summary, rows, blocked):
    """Report only searchable editions while retaining the source totals."""
    summary.update(sourceEditions=summary["indexed"], sourcePages=summary["pages"],
                   withheld=len(blocked))
    for key, d in blocked.items():
        lang=key.rsplit("-",1)[1]
        summary["indexed"]-=1
        summary["editions"][lang]-=1
        summary["pages"]-=len(d["pages"])
        summary["ocrPages"]-=len(d.get("ocr",[]))
        summary["emptyPages"]-=sum(not page for page in d["pages"])
    summary["withAnnex"]=sum(any(r["reg"]+"-"+lang not in blocked for lang in r["digests"]) for r in rows)


def snapshot(rows,previous,initial=False,deltas=None):
    stamp=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
    byreg={r['reg']:r for r in rows}
    require(len(byreg)==len(rows)>8000 and len(rows)>=.97*len(previous),'Unexpected register size')
    for r in rows:r['digests']={}
    indexed=pages=empty=ocr=0
    holds={(x["edition"],x["sha256"]) for x in json.loads((OUT/"withheld.json").read_text())}
    blocked={}
    for part in sorted(OUT.glob('part-*.json.gz')):
        for key,d in read(part,{}).items():
            reg,lang=key.rsplit('-',1)
            require(d['url']==byreg[reg]['files'][lang],key)
            byreg[reg]['digests'][lang]=dict(sha=d['sha'],pages=len(d['pages']))
            if (key,d["sha"]) in holds:
                blocked[key]=d
            indexed+=1
            pages+=len(d['pages'])
            ocr+=len(d.get('ocr',[]))
            empty+=sum(not p for p in d['pages'])
    linked=sum(len(r['files']) for r in rows)
    require(indexed>linked*.99 and linked>7000 and pages>indexed,'Annex coverage')
    events=[] if initial else compare({r['reg']:r for r in previous},byreg,stamp,deltas)
    history=[] if initial else json.loads((OUT/'changes.json').read_text())
    require(len(events)<2000,'Unexpected number of changes')
    notices=[dict(registration=r['reg'],company=r['name'],status=r['status'],source=r['detail']) for r in rows if r['status']!='A']
    summary=dict(checkedAt=stamp,registrations=len(rows),withAnnex=sum(bool(r['digests']) for r in rows),
                 linked=linked,indexed=indexed,pages=pages,emptyPages=empty,ocrPages=ocr,states=collections.Counter(r['status'] for r in rows),
                 editions=collections.Counter(l for r in rows for l in r['digests']),newEvents=len(events),recent=min(len(events+history),50),notices=len(notices))
    apply_holds(summary, rows, blocked)
    print(summary)
    for name,value in [('changes',events+history),('summary',summary),('notices',notices)]:
        (OUT/(name+'.json')).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
    write(OUT/'registry.json.gz',rows)

if __name__=='__main__':
    old=read(OUT/'registry.json.gz',[])
    if '--initial' in sys.argv:snapshot(old,[],True)
    else:
        require(old and all('digests' in r for r in old),'Baseline required')
        rows=registry()
        deltas=refresh(rows)
        snapshot(rows,old,deltas=deltas)
