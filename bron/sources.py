from pathlib import Path
import json,re,sys
import net
from opslag import put
base=Path(__file__).parent
files=base/'law'
files.mkdir(exist_ok=True)
def get(url,name):
 path=files/name
 if path.exists():return path.read_bytes()
 try:
  status,b,_=net.get(url,{'Accept':'application/json' if 'ws.vlpar' in url else '*/*'})
  if status!=200:raise OSError(status)
  if 'ws.vlpar' in url:json.loads(b)
  put(path,b)
  return b
 except net.Refused:raise
 except Exception as e:print(name,e,flush=True)
# Vanaf dit plenaire verslag volgen we elk wetsvoorstel en wetsontwerp. Oudere verslagen in law/ horen bij gekozen.txt.
EERSTE=130
def gekozen(patroon=r'\d{4}'):
 """Wat in gekozen.txt staat: de dossiernummers, of met een ander patroon de oudere plenaire verslagen (ip095)."""
 p=base/'gekozen.txt'
 return [x.strip() for x in p.read_text(encoding='utf8').splitlines() if re.fullmatch(patroon,x.strip())] if p.exists() else []
def agendas():
 for f in sorted((base/'cache').glob('*.json'),reverse=True):
  for i in json.loads(f.read_bytes())['items']:
   v=i['vergadering']
   if v.get('besloten-vergadering') or v.get('status')!='afgelopen':continue
   for j in v.get('journaallijn',[]):
    for p in j.get('parlementair-initiatief',[]):
     if 'decreet' in p['objecttype']['naam'].lower() and p.get('volgnr')=='1':yield v,p
   for a in v.get('agenda-item',[]):
    for l in a['agenda-lijn']:
     for p in l['parlementair-initiatief']:
      if 'decreet' in p['objecttype']['naam'].lower() and p.get('volgnr')=='1':yield v,p
if __name__=='__main__':
 if 'reports' in sys.argv:
  data=json.loads((base/'laws.js').read_text(encoding='utf8')[11:-2])
  from lxml import html
  for key,level,kind,subject,no,submitted,authors,events,url,*more in data:
   if not any(d[1]=='Commissie' and d[0]>='2026-10-01' and d[3] in ('Aangenomen','Verworpen') for d in events):continue
   if level==2:
    docs=json.loads((files/f'vl{key[1:]}.json').read_bytes())['parlementair-initiatief']
    links=[x.get('filewebpath') for x in docs if x['objecttype']['naam']=='Verslag']
   else:
    doc=html.fromstring((files/f'56{key}.html').read_bytes().decode('cp1252','replace'))
    codes=re.findall(r'Verslag (56K\d{7}) ', ' '.join(doc.text_content().split()))
    links=[f'https://www.dekamer.be/FLWB/PDF/56/{key[1:]}/{code}.pdf' for code in codes]
   if len(links)==1 and links[0] and links[0].startswith(('https://docs.vlaamsparlement.be/','https://www.dekamer.be/')):
    if get(links[0],key+'.pdf'):(files/(key+'.url.txt')).write_text(links[0])
 if 'results' in sys.argv:
  for i in dict.fromkeys(p['id'] for v,p in agendas()):
   b=get(f'https://ws.vlpar.be/e/opendata/pi/{i}',f'vl{i}.json')
   if not b:continue
   p=json.loads(b)
   if any(x.get('status') in ('aangenomen in plenaire vergadering','verworpen in plenaire vergadering') for x in p['procedureverloop']):
    get(f'https://www.vlaamsparlement.be/nl/parlementaire-documenten/parlementaire-initiatieven/{i}',f'web{i}.html')
 if 'detail' in sys.argv:
  for i in dict.fromkeys(p['id'] for v,p in agendas()):
   get(f'https://ws.vlpar.be/e/opendata/pi/{i}',f'vl{i}.json')
 if 'dossiers' in sys.argv:
  from lxml import html
  known=[int(p.stem[3:]) for p in files.glob('56K????.html')]
  nums=set(range(1870,max(known+[1970])+31))
  for path in files.glob('ip???.html'):
   if int(path.stem[2:])<EERSTE:continue
   s=html.fromstring(path.read_bytes().decode('cp1252','replace'))
   for p in s.xpath('//p'):
    line=' '.join(p.text_content().split())
    if re.search(r'wetsvoorstel|wetsontwerp',line,re.I):
     nums.update(int(n) for n in re.findall(r'\((\d{1,4})/\d[^)]*\)',line) if 0<int(n)<2000)
  print(len(nums),flush=True)
  for n in sorted(nums,reverse=True):
   get(f'https://www.dekamer.be/flwb/html/56/N/56K{n:04}.html',f'56K{n:04}.html')
 if 'gekozen' in sys.argv:
  for n in gekozen():get(f'https://www.dekamer.be/flwb/html/56/N/56K{n}.html',f'56K{n}.html')
  for n in gekozen(r'ip\d{3}'):get(f'https://www.dekamer.be/doc/PCRI/html/56/{n}x.html',n+'.html')
 if 'vl' in sys.argv:
  ids=list(dict.fromkeys(str(p['id']) for v,p in agendas()))
  for i in range(0,len(ids),5):
   batch=','.join(ids[i:i+5])
   b=get('https://ws.vlpar.be/e/opendata/pi/lijst?id='+batch,'pis'+batch+'.json')
   if not i and not b:break
 if 'fed' in sys.argv:
  from kamer_fetch import fetch
  fetch()

