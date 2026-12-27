"""Pack extracted records and an audit manifest. PDFs stay outside the web root."""
import fitz, json, gzip, re, hashlib, sys
from pathlib import Path
from extract import clean,terms,date
def supplement(d,path):
    pdf=fitz.open(path)
    assert d['sha256']==hashlib.sha256(path.read_bytes()).hexdigest()
    flags=[]
    extension=re.search(r'(?i)(?:verlengd tot|prolonged until|extended until)\s*:?\s*([0-9-]+)',clean(pdf[0].get_text()))
    d['extendedUntil']=date(extension[1]) if extension else None
    for p in pdf:
        raw=p.get_text()
        if re.search(r'doorgehaald|ingetrokken|geschorst|schorsing|withdrawn|struck (?:out|through)|suspend|suspension',raw,re.I):
            flags.append(p.number+1)
        # Index orphan technical terms, e.g. a scope table spanning a page break.
        body=re.split(r'(?i)(?:vervangt bijlage|replaces annex)[^\n]*',raw)[-1]
        body=re.split(r'(?i)(?:deze bijlage is goedgekeurd|this annex (?:has been|is) approved|dutch accreditation council|raad voor accreditatie)',body)[0]
        page_rows=[r for r in d['rows'] if r[0]==p.number+1]
        if not page_rows:
            d['rows'].append([p.number+1,[],[],'',terms(body)])
        elif not page_rows[0][2]:
            page_rows[0][4]=terms(body)
        else:
            missing=set(terms(body))
            for row in page_rows:
                missing.difference_update(terms(' '.join(row[1]+row[2]+row[4])))
            if missing:
                d['rows'].append([p.number+1,[],[],'',sorted(missing)])
    d['rows'].sort(key=lambda row:row[0])
    d['reviewPages']=flags

def process(key,link,path,d):
    tag=key+'-'+link['lang']
    if tag=='I218-NL' and 'I I218, type A' in clean(fitz.open(path)[0].get_text()):
        d['number']=key
    if d['number']!=key or d['lang']!=link['lang'] or not d['end'] or not d['standard']:
        raise ValueError((tag,d['number'],d['standard'],d['end']))
    supplement(d,path)
    rows=d.pop('rows')
    d.pop('sites')
    d.pop('number')
    d['keywordPages']=[r[0] for r in rows if not r[2] and not any(s[0]==r[0] and s[2] for s in rows)]
    d.update(url=link['url_without_cache_buster'],rows=sum(bool(r[2]) for r in rows),entries=len(rows))
    return d,rows

def pack(dest,records,stamp):
    dest.mkdir(exist_ok=True,parents=True)
    manifest=[]
    batch=bytearray()
    parts=[]
    def flush():
        name=f'part-{len(parts):03}.gz'
        content=gzip.compress(batch,compresslevel=7,mtime=0)
        (dest/name).write_bytes(content)
        parts.append([name,hashlib.sha256(content).hexdigest()])
        batch.clear()
    for d,rows in records:
        manifest.append(d)
        batch.extend((json.dumps(rows,ensure_ascii=False,separators=(',',':'))+'\n').encode())
        if len(batch)>1500000:flush()
    if batch:flush()
    for f in dest.glob('part-*.gz'):
        if f.name not in dict(parts):f.unlink()
    (dest/'manifest.json').write_text(json.dumps(dict(date=stamp,documents=manifest,parts=parts),ensure_ascii=False,separators=(',',':')))

if __name__=='__main__':
    root=Path(sys.argv[1])
    dest=Path(sys.argv[2])
    registry=json.loads((dest/'register.json').read_text())
    records=[]
    for reg in registry:
        key=reg['registration_number']
        for link in reg['scope_pdf_urls']:
            tag=key+'-'+link['lang']
            records.append(process(key,link,root/'pdf'/(tag+'.pdf'),json.loads((root/'out'/(tag+'.json')).read_text())))
    pack(dest,records,json.loads((dest/'summary.json').read_text())['date'])
