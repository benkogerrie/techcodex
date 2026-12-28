"""Keep unordered page vocabulary, never the annex or original passages."""
from pathlib import Path
import subprocess
import fitz, threading, time, hashlib, re, unicodedata, gzip, json, datetime, collections
from concurrent.futures import ThreadPoolExecutor
from registry import OUT, BASE, session, require

local=threading.local()
today=datetime.date.today().isoformat()
def read(path,default):
    return json.loads(gzip.decompress(path.read_bytes())) if path.exists() else default

def write(path,obj):
    path.write_bytes(gzip.compress(json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode(),mtime=0))

def download(job):
    key,url=job
    try:
        if not hasattr(local,'client'):local.client=session()
        time.sleep(.35)
        require(url.startswith(BASE+'/files/data/as/pdf/'),'url')
        with local.client.get(url,timeout=60,allow_redirects=False,stream=True) as r:
            require(r.status_code==200,str(r.status_code))
            buf=bytearray()
            for chunk in r.iter_content(65536):
                buf.extend(chunk)
                require(len(buf)<60000000,'size')
            return buf
    except Exception as e:
        print('Unavailable',key,type(e).__name__,flush=True)

def extract(buf,url):
    pages=[]
    ocr=[]
    with fitz.open(stream=buf,filetype='pdf') as pdf:
        require(0<len(pdf)<5000,'pages')
        for p in pdf:
            text=p.get_text()
            if not re.search(r'[a-zA-Z0-9]{2}',text):
                scale=min(2.5,3400/max(p.rect.width,p.rect.height))
                img=p.get_pixmap(matrix=fitz.Matrix(scale,scale),colorspace=fitz.csGRAY)
                text=subprocess.run(['tesseract','stdin','stdout','-l','deu+eng'],input=img.tobytes('png'),
                                    stdout=subprocess.PIPE,timeout=60,check=True).stdout.decode()
                ocr.append(len(pages)+1)
            text=re.sub(r'\S+@\S+|https?://\S+|www\.\S+',' ',text)
            text=re.sub(r'(?<=[a-zäöü])-\n(?=[a-zäöü])','',text)
            text=unicodedata.normalize('NFKD',text.lower().replace('ß','ss')).encode('ascii','ignore').decode()
            terms=sorted({w for w in re.findall('[a-z0-9]+',text) if 1<len(w)<=60})
            pages.append(' '.join(terms))
    return dict(url=url,sha=hashlib.sha256(buf).hexdigest(),checked=today,pages=pages,ocr=ocr)

def shard(key):return int(hashlib.sha256(key.encode()).hexdigest(),16)%128

DAILY = frozenset(json.loads(Path(__file__).with_name('daily-editions.json').read_text()))

def due(key,checked,now):
    if key in DAILY:
        return datetime.date.fromisoformat(checked) != now

    # Spread the full recheck over 28 days, including after a missed run.
    slot=int(hashlib.sha256(key.encode()).hexdigest(),16)%28
    latest=now.toordinal()-(now.toordinal()-slot)%28
    return datetime.date.fromisoformat(checked).toordinal()<latest

def vocabulary_delta(old,new):
    a=set(' '.join(old['pages']).split())
    b=set(' '.join(new['pages']).split())
    def examples(words):
        return sorted(w for w in words if len(w)>=5 and not w.isdigit())[:8]
    return dict(added=len(b-a),removed=len(a-b),examplesAdded=examples(b-a),examplesRemoved=examples(a-b))

def refresh(rows):
    jobs={r['reg']+'-'+lang:url for r in rows for lang,url in r['files'].items()}
    paths=[OUT/f'part-{i:03}.json.gz' for i in range(128)]
    missing=[]
    deltas={}
    with ThreadPoolExecutor(6) as pool:
        for i,path in enumerate(paths):
            old=read(path,{})
            docs={}
            todo=[]
            for key,url in jobs.items():
                if shard(key)!=i:continue
                doc=old.get(key)
                if doc and (all(doc['pages']) or 'ocr' in doc) and doc['url']==url and not due(key,doc['checked'],datetime.date.today()):
                    docs[key]=doc
                else:todo.append((key,url))
            for n in range(0,len(todo),12):
                batch=todo[n:n+12]
                for (key,url),buf in zip(batch,pool.map(download,batch)):
                    try:
                        if buf:docs[key]=extract(buf,url)
                    except Exception as e:print('Parse failure',key,type(e).__name__,flush=True)
                    if key in docs and key in old and docs[key]['sha']!=old[key]['sha']:
                        deltas[key]=vocabulary_delta(old[key],docs[key])
                    if key not in docs:
                        missing.append(key)
                        if key in old:raise ValueError('Lost annex '+key)
            if docs!=old or not path.exists():write(path,docs)
            if i%8==0:print('Bucket',i,'of 128. Missing',len(missing),flush=True)
    print('Unavailable',len(missing),missing[:20])
    require(len(missing)<len(jobs)*.01,'Too many missing annexes')
    return deltas

if __name__=='__main__':
    refresh(read(OUT/'registry.json.gz',[]))
