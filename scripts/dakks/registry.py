from lxml import html
import requests, re
URL='https://www.dakks.de/de/akkreditierte-stellen-suche.html'
s=requests.Session()
s.headers['User-Agent']='TechCodex/0.5 (https://techcodex.org/about)'
res=s.get(URL,timeout=40)
res.raise_for_status()
form=html.fromstring(res.content.decode()).xpath('//form[@id="as-search-form"]')[0]
res=s.post(URL,data=form.form_values(),headers={'Referer':URL},timeout=50)
print(res.status_code,res.url.split('?')[0],len(res.content))
res.raise_for_status()
d=html.fromstring(res.content.decode())
print(' '.join(d.xpath('//main')[0].text_content().split())[:1500])
for f in d.xpath('//main//form'):
 print(f.get('id'),f.get('method'),[(k,v[:50]) for k,v in f.form_values() if 'token' not in k.lower()][:25])
for a in d.xpath('//main//a[@href]'):
 u=a.get('href')
 if any(m in u for m in ['?','pdf','ergebnis','detail']) and 'token' not in u.lower():print('link',u[:180])
print('done')
