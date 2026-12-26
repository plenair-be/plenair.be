"""Haalt de verslagen van de Kamer op die nog niet lokaal staan (law/ip###.html en law/ic###.html)."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import net
from net import AGENT
from opslag import put
files=Path(__file__).resolve().parent/'law'
def get(job):
 kind,n=job
 path=files/f'{kind}{n:03}.html'
 if path.exists():return 'lokaal'
 url=f"https://www.dekamer.be/doc/{'PCRI' if kind=='ip' else 'CCRI'}/html/56/{kind}{n:03}x.html"
 try:status,data,_=net.get(url)
 except net.Refused:raise
 except OSError:return 'mislukt'
 if status==404:return 'nog niet gepubliceerd'
 if len(data)<5000:return 'mislukt'
 put(path,data);return 'nieuw'
def last(kind,floor):return max([int(p.stem[2:]) for p in files.glob(kind+'???.html')]+[floor])
def fetch(ahead=30):
 """Vult gaten op en kijkt `ahead` nummers verder dan het laatste bekende verslag."""
 files.mkdir(exist_ok=True)
 jobs=[('ip',n) for n in range(147,last('ip',159)+8)]+[('ic',n) for n in range(474,max(last('ic',474)+ahead,560))]
 with ThreadPoolExecutor(3) as pool:res=dict(zip(jobs,pool.map(get,jobs)))
 for state in sorted(set(res.values())):
  print(state,[k+str(n) for (k,n),v in res.items() if v==state] if state!='lokaal' else sum(v==state for v in res.values()))
 return res
if __name__=='__main__':fetch()
