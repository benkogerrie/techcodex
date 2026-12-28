"""Official HAA register and suspension/withdrawal list. Exclude contact fields."""
from refresh import publish
import requests,time,datetime
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

ROOT='https://akreditacija.gov.hr/'
SOURCE=ROOT+'frontend/registar-akreditacija/'
def collect():
    s=requests.Session()
    s.mount('https://',HTTPAdapter(max_retries=Retry(total=4,backoff_factor=2,status_forcelist=[429,500,502,503,504])))
    def get(path,sort,skip=0):
        time.sleep(.65)
        r=s.get(ROOT+'backend/Rest/Akreditacija/Registar'+path,params=dict(culture='hr',sort=sort,top=50,skip=skip),timeout=75)
        r.raise_for_status()
        return r.json()
    byreg={}
    count=None
    seen=set()
    while count is None or len(seen)<count:
        data=get('Browse/RecordsAndTotalCount','BrojPotvrde asc',len(seen))
        count=data['TotalCount']
        if not data['Records']:raise ValueError('Missing HAA records')
        for d in data['Records']:
            if d['ID'] in seen:raise ValueError('Duplicate HAA record at '+str(len(seen)))
            seen.add(d['ID'])
            reg=str(d['BrojPotvrde'])
            expiry=datetime.datetime.strptime(d['DatumIsteka'].rstrip('.'),'%d.%m.%Y').date()
            row=byreg.setdefault(reg,dict(reg=reg,name=d['AkreditornoTijelo'],city=d['Mjesto'] or '',link=SOURCE,
                status='Expired' if expiry<datetime.date.today() else 'Active',rows=[]))
            row['rows'].append(' · '.join(' '.join(t.split()) for t in (d['Norma'],d['AkreditacijskaShema'],d['Podrucje']) if t))
    if len(seen)!=count or count<400:raise ValueError('Register coverage')
    path='SuspendiranihPovucenihBrowse/'
    sort='DatumSuspenzijePovlacenja desc'
    n=get(path+'TotalCount',sort)['TotalCount']
    notices=[]
    for i in range(0,n,50):notices.extend(get(path,sort,i)['Records'])
    if len(notices)!=n:raise ValueError('Status coverage')
    for d in sorted(notices,key=lambda d:d['DatumSuspenzijePovlacenja']):
        reg=str(d['BrojPotvrde'])
        row=byreg.setdefault(reg,dict(reg=reg,name=d['NazivTOS'],city='',rows=[]))
        row['link']=SOURCE.rstrip('/')+'-suspendiranih/'
        row['status']=d['NadStatusNaziv']+' · '+d['DatumSuspenzijePovlacenja'][:10]
    return sorted(byreg.values(),key=lambda d:d['reg'])

if __name__=='__main__':publish(collect(),'hr','Source: Hrvatska akreditacijska agencija (HAA)')
