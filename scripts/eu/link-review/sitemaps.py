"""Read only the eight public LabCoda country sitemaps in memory. Keep no profile URLs."""
from urllib.parse import urlsplit,unquote
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
import requests,xml.etree.ElementTree as ET,re
countries='it fr es de lt pl cz sk'.upper().split()
def read(cc):
    url='https://labcoda.pl/sitemap-accreditation-'+cc.lower()+'.xml'
    r=requests.get(url,timeout=55,allow_redirects=False)
    if r.status_code!=200 or len(r.content)>32_000_000:raise ValueError(cc+' failed sitemap retrieval')
    root=ET.fromstring(r.content)
    entries=root.findall('{*}url')
    if not entries: raise ValueError(cc+' empty sitemap')
    d=Counter()
    for entry in entries:
        loc=entry.findtext('{*}loc')
        s=urlsplit(loc)
        if s.scheme!='https' or s.netloc!='labcoda.pl' or s.query or s.fragment:
            raise ValueError(cc+' review unexpected host or URL')
        route=unquote(s.path)
        match=re.fullmatch(r'/(?:([a-z]{2})/)?laboratorium/'+cc+'/(.*)',route)
        if not match: raise ValueError(cc+' review unexpected route')
        d[(match[1] or "pl", match[2].rstrip('/'))]+=1
    return d

def load_all():
    with ThreadPoolExecutor(3) as pool:
        return dict(zip(countries,pool.map(read,countries)))
