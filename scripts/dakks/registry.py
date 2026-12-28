from lxml import html
import requests, re
URL='https://www.dakks.de/de/akkreditierte-stellen-suche.html'
s=requests.Session()
s.headers['User-Agent']='TechCodex/0.5 (https://techcodex.org/about)'
res=s.get(URL,timeout=40)
res.raise_for_status()
form=html.fromstring(res.content.decode()).xpath('//form[@id="as-search-form"]')[0]
res=s.post(URL,data=form.form_values()+[("as_submit","Suche starten")],headers={"Origin":"https://www.dakks.de",'Referer':URL},timeout=50)
print(res.status_code,res.url.split('?')[0],len(res.content))
if res.status_code!=200:
 from selenium import webdriver
 from selenium.webdriver.common.by import By
 options=webdriver.ChromeOptions()
 options.add_argument('--headless=new')
 with webdriver.Chrome(options=options) as browser:
  browser.get(URL)
  browser.find_element(By.NAME,'as_submit').send_keys('\ue007')
  import time
  time.sleep(3)
  print(browser.current_url.split('?')[0],browser.find_element(By.TAG_NAME,'body').text[-300:])
  res._content=browser.page_source.encode()
d=html.fromstring(res.content.decode())
print(' '.join(d.xpath('//main')[0].text_content().split())[:1500])
for f in d.xpath('//main//form'):
 print(f.get('id'),f.get('method'),[(k,v[:50]) for k,v in f.form_values() if 'token' not in k.lower()][:25])
for a in d.xpath('//main//a[@href]'):
 u=a.get('href')
 if any(m in u for m in ['?','pdf','ergebnis','detail']) and 'token' not in u.lower():print('link',u[:180])
print('done')
