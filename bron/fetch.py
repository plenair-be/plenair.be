import datetime as dt,json,time,pathlib,urllib.request
def fetch(cache, refresh=False, recent=0):
    """recent=2 herlaadt alleen de laatste twee maanden."""
    now=dt.date.today()
    cache.mkdir(exist_ok=True,parents=True)
    for n in range(now.year*12+now.month-1,2024*12+7,-1):
        y,m=divmod(n,12)
        for t in ('plen','comm'):
            path=cache/f'{y}-{m+1:02}-{t}.json'
            if path.exists() and not (refresh or now.year*12+now.month-1-n<recent):continue
            url=f'https://ws.vlpar.be/e/opendata/verg/volledig/zoek?year={y}&month={m+1}&type={t}'
            for i in range(3):
                try:
                    time.sleep(.65+2*i)
                    req=urllib.request.Request(url,headers={'Accept':'application/json','User-Agent':'python-urllib (open data)'})
                    with urllib.request.urlopen(req,timeout=60) as r:data=r.read()
                    obj=json.loads(data)
                    assert 'items' in obj
                    path.write_bytes(data)
                    print(path,len(data),flush=True)
                    break
                except Exception as e:
                    print(e,flush=True)
                    if i==2:raise
if __name__=='__main__': fetch(pathlib.Path(__file__).parent/'cache')
