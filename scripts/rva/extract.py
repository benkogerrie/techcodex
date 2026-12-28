"""Extract factual scope fields locally. Python 3.12, PyMuPDF 1.26.6."""
import datetime, hashlib, json, re, sys, unicodedata
from pathlib import Path
import fitz

def clean(s):
    return ' '.join(unicodedata.normalize('NFKC', s or '').replace('\xad','').split())

def fact(s):
    s = clean(s)
    s = re.sub(r'(?i)^(het )?(bepalen van (het aantal |de |het )?|determination of (the )?)', '', s)
    return s if len(s)<=150 else s[:147].rsplit(' ',1)[0]+'…'

def terms(s):
    return sorted(set(re.findall(r'[\w.%-]{3,48}',s.lower())) - {'het','een','voor','van','the','with','and','der','naar','met','rva','dit','deze'})

def date(s):
    try:return datetime.datetime.strptime(s,'%d-%m-%Y').date().isoformat()
    except ValueError:return None

def site_legend(sites, pages):
    """Keep only unambiguous Dutch postcode and town facts for code lookups."""
    legend=[]
    for code,address in sites.items():
        if not address or not re.fullmatch(r'[A-Za-z0-9._-]{1,32}',code):
            continue
        # Reject truncated addresses, footnotes and combined addresses.
        if len(re.findall(r'\b[1-9]\d{3}\s*[A-Z]{2}\b', address))!=1:
            continue
        value=re.sub(r'(?i)\s+(?:the netherlands|netherlands|nederland)$','',address)
        m=re.search(r"\b([1-9]\d{3})\s*([A-Z]{2})\s+((?:[^\W\d_]|[ .’'()-])+)$",value)
        if m and any(c.isalpha() for c in m[3]):
            legend.append([code, f'{m[1]} {m[2]} {m[3]}',pages[code]])
    return legend

def extract(path):
    path=Path(path)
    reg,lang=path.stem.split('-')
    pdf=fitz.open(path)
    first=clean(pdf[0].get_text())
    norm=re.search(r'(?i)document\s*:\s*(.*?)\s*(?:registratie|registration)',first)
    dates=re.search(r'(?i)(?:geldig van|valid from)\s*:?\s*([0-9-]+)\s*(?:tot|to)\s*([0-9-]+)',first)
    found=re.search(r'(?i)(?:registratienummer|registration number)\s*:?\s*([A-Z])\s*(\d+)',first)
    info=dict(reg=reg,lang=lang,number=''.join(found.groups()) if found else None,
              standard=norm.group(1)[:90] if norm else None,
              start=date(dates[1]) if dates else None,end=date(dates[2]) if dates else None,
              sha256=hashlib.sha256(path.read_bytes()).hexdigest(),pages=len(pdf))
    rows=[]; sites={}; site_pages={}; headers={}; fallback=[]; empty=[]
    for page in pdf:
        num=page.number+1
        raw=page.get_text()
        if len(clean(raw))<70:empty.append(num)
        before=len(rows)
        try: tables=page.find_tables().tables
        except Exception:tables=[]
        for table in tables:
            n=table.col_count
            if n<2:continue
            prev=['']*n
            addr=False
            for line_index,line in enumerate(table.extract()):
                cells=[clean(c) for c in line]
                text=' '.join(cells).strip()
                if not text:continue
                h=cells[0].lower()
                if h in ('location','locatie','locatie(s)','location(s)') and n<=3:
                    addr=True
                    continue
                if addr:
                    if len(cells[-1])<=32 and cells[-1] and cells[0]:
                        code,address=cells[-1],fact(cells[0])
                        site_pages.setdefault(code,num)
                        sites[code]=address if sites.get(code,address)==address else ''
                    continue
                if (re.match(r'^(nr\.?|no\.?|code|nummer|number|volgnr\.?)$',h) or
                    re.search(r'(?i)^(product1? / productgroep|norm / normatief document|product1? / product group|materiaal of product|material or product|werkveld|gebied van inspectie|inspection field|field of inspection)',h) or
                    cells[-1].lower() in ('location','locatie','locations','locatie(s)','location(s)')):
                    headers[n]=[fact(c) for c in cells];continue
                if sum(bool(c) for c in cells)<2:continue
                labels=headers.get(n,[])
                # Carry only geometrically merged cells, never blank independent cells.
                for i,c in enumerate(line):
                    if c is None and prev[i] and table.rows[line_index].cells[i] is None:cells[i]=prev[i]
                prev=cells
                fields=[fact(c) for c in cells]
                flags=terms(' '.join(c for c in cells if len(c)>150))
                rows.append([num,labels,fields,'',flags])
        if len(rows)==before:
            body=re.split(r'(?i)(?:vervangt bijlage|replaces annex)[^\n]*',raw)[-1]
            body=re.split(r'(?i)(?:dutch accreditation council|raad voor accreditatie)',body)[0]
            tokens=terms(body)
            if tokens:
                fallback.append(num)
                rows.append([num,[],[], '',tokens])
    # Resolve exact single-code addresses only after seeing all legends.
    for row in rows:
        if row[1] and re.match('(?i)locati',row[1][-1]):
            row[3]=sites.get(row[2][-1],'')
    return dict(**info,sites=sites,siteLegend=site_legend(sites,site_pages),
                rows=rows,keywordPages=fallback,emptyPages=empty)

if __name__=='__main__':
    data=extract(sys.argv[1])
    Path(sys.argv[2]).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
