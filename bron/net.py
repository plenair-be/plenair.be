"""Beleefd ophalen: vaste tussentijd per website, alleen downloaden wat veranderd is, stoppen bij een weigering."""
from email.utils import formatdate
import threading,time,urllib.error,urllib.parse,urllib.request as req
AGENT='python-urllib (parlementaire gegevens)'
PAUSE={'www.dekamer.be':5,'data.europarl.europa.eu':2}  # crawl-delay uit robots.txt van de Kamer en van het Europees Parlement
_last={};_lock=threading.Lock()
class Refused(Exception):pass
def wait(host):
 with _lock:
  at=max(time.monotonic(),_last.get(host,-1e9)+PAUSE.get(host,.7));_last[host]=at
 time.sleep(max(0,at-time.monotonic()))
def rejected(data):return len(data)<5000 and b'Request Rejected' in data
def get(url,headers={},timeout=60,read=None):
 """Geeft (status, inhoud, kopregels). Status 304 en 404 zijn gewone antwoorden."""
 host=urllib.parse.urlsplit(url).hostname
 for attempt in range(2):
  wait(host)
  try:
   with req.urlopen(req.Request(url,headers={'User-Agent':AGENT,**headers}),timeout=timeout) as r:
    data=read(r) if read else r.read()
    if isinstance(data,bytes) and rejected(data):raise Refused(host)
    return r.status,data,r.headers
  except urllib.error.HTTPError as e:
   if e.code in (304,404):return e.code,b'',e.headers
   if e.code in (401,403,429):raise Refused(f'{host} antwoordt {e.code}')
   if attempt:raise
  except OSError:
   if attempt:raise
  time.sleep(4)
def changed(url,path,known,headers={},timeout=60):
 """Zoals get, maar vraagt eerst of het bestand sinds de vorige keer veranderd is."""
 h=dict(headers)
 if path.exists():
  if known.get('etag'):h['If-None-Match']=known['etag']
  else:h['If-Modified-Since']=known.get('mod') or formatdate(path.stat().st_mtime,usegmt=True)
 return get(url,h,timeout)
