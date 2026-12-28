from refresh import requests,publish,datetime
def collect():
    r=requests.get('https://techcodex-latak.robbie-56a.workers.dev/scopes',timeout=50)
    r.raise_for_status()
    data=r.json()
    if datetime.datetime.now(datetime.timezone.utc)-datetime.datetime.fromisoformat(data['checkedAt'])>datetime.timedelta(hours=3):raise ValueError('Stale LV feed')
    rows=data['items']
    if not all(x['link'].startswith('https://www.latak.gov.lv/') for x in rows):raise ValueError('Source')
    return rows
if __name__=='__main__':publish(collect(),'lv','Source: Latvijas Nacionālais akreditācijas birojs (CC0 1.0)')
