from pathlib import Path
import collections,unicodedata,gzip,io,json,re,base64,datetime,html,zipfile,sys,hashlib,urllib.parse
from opslag import put
import build_code
base=Path(__file__).resolve().parent
cache=base/'cache'
out=base.parent/'uit'
out.mkdir(exist_ok=True)
data=[]
stamp=base/'snapshot.txt'
if '--refresh' in sys.argv:
 from fetch import fetch
 fetch(cache,True)
if cache.exists():
 assert len(list(cache.glob('*.json')))>=56, 'Gebruik --refresh voor de volledige import'
 assert (base/'kamer/data/sessions/56/plenary/questions.parquet').exists()
else:
 assert (base/'data.js').exists() and stamp.exists()
def clean(t):
 return ' '.join(html.unescape(re.sub(r'<[^>]+>','',t or '')).split())
def unique(xs):return list(dict.fromkeys(x for x in xs if x))
def collect():
 import duckdb
 frans={}  # de Kamer geeft elke vraag ook een Franse titel
 for t in ['commission','plenary']:
  p=base/'kamer/data/sessions/56'/t/'questions.parquet'
  sql='select date,meeting_id,question_id,topics_nl,questioners,questionees,internal_ids,topics_fr from read_parquet(?)'
  if t=='commission':sql+=' where is_written=false'
  for date,mt,i,topics,ask,to,ids,sujets in duckdb.sql(sql,params=[str(p)]).fetchall():
   names=lambda x:unique(map(clean,(x or '').split(',')))
   code=('C' if t=='commission' else 'P')+mt+'-'+i
   nl,fr=[[clean(x) for x in (t or '').split(';')] for t in (topics,sujets)]
   data.append([code,date,unique(nl),names(ask),names(to),ids,[],None])
   if len(nl)==len(fr) and all(fr):
    pair=dict(reversed(list(zip(nl,fr))));frans[code]=[pair[x] for x in unique(nl)]
 seen=set()
 for path in sorted(cache.glob('*.json'),reverse=True):
  for item in json.loads(path.read_bytes())['items']:
   v=item['vergadering']
   if v.get('besloten-vergadering') or v.get('status')!='afgelopen':continue
   for j in v.get('journaallijn',[]):
    if not j.get('vrageninterpellatie'):continue
    date=j['datum'][:10]
    questions=[]; ask=[]; to=[]; parties=[]; links=[]
    for q in j['vrageninterpellatie']:
     if q['id'] in seen or q.get('objectstatus')!='behandeld' or q['objecttype']['naam'] not in ['Actuele vraag','Vraag om uitleg']:continue
     title=re.sub('^over ','',clean(q.get('onderwerp')),flags=re.I)
     if not title:continue
     seen.add(q['id'])
     questions.append(title[0].upper()+title[1:])
     people=[]
     for group in q['contacttype']:
      for person in group['contact']:
       name=clean(person.get('voornaam','')+' '+person['naam'])
       if group['beschrijving']=='Vraagsteller':
        ask.append(name); people.append(name); parties.append(person.get('fractie',{}).get('naam',''))
       elif group['beschrijving']=='Ondervraagde minister':to.append(name)
     links.append([q['id'],people])
    if not questions:continue
    code=('V' if path.stem.endswith('plen') else 'U')+str(j['id'])
    video=v.get('video-youtube-id')
    if video and not re.fullmatch(r'[\w-]{11}',video):video=None
    data.append([code,date,questions,ask,unique(to),links,parties,video])
 from kamer_vragen import rows
 data.extend(rows({x[0].split('-')[0] for x in data if x[0][0] in 'PC'},frans))
 print('Franse titels',len(frans));put(base/'vragen-fr.json',json.dumps(frans,ensure_ascii=False,separators=(',',':')))
 raw=(base/'indexdata.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';')
 fold=lambda s:''.join(c for c in unicodedata.normalize('NFKD',s.lower()) if c.isalnum())
 groups={fold(m[1]):m[2] for m in json.loads(raw)['members'] if m[0]==1}
 for r in data:
  if r[0][0] in 'PC':r[6]=[groups.get(fold(n),'') for n in r[3]]
 data.sort(key=lambda r:r[1],reverse=True)
 for k in 'PCVU':
  rows=[x for x in data if x[0][0]==k]
  print(k,len(rows),rows[0][1],rows[-1][1],sum(not x[3] for x in rows),sum(not x[4] for x in rows))
 assert len(data)==len(set(x[0] for x in data))
 assert all(x[2] and re.fullmatch(r'[PCVU][0-9-]+',x[0]) for x in data)
 text=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
 put(base/'data.js','const rows='+text+';\n')
 put(stamp,datetime.date.today().strftime('%d/%m/%Y'))
def pack(path,items):
 """Zipbestand in één keer klaarzetten. items: (bestand, naam in de zip)"""
 box=io.BytesIO()
 with zipfile.ZipFile(box,'w',zipfile.ZIP_DEFLATED) as z:
  for p,name in items:z.write(p,name)
 put(path,box.getvalue())
version=out/'versie.js'
PICTURES=('favicon.ico','apple-touch-icon.png','deel.png')  # tabblad, beginscherm van een gsm en voorbeeld bij gedeelde links
TALEN=('fr','de','en')
def write_version(checked=None):
 """versie.js vertelt geopende pagina's welke versie de nieuwste is en wanneer de bronnen nagekeken zijn."""
 if not checked:
  found=re.search(r'"controle":"([^"]+)"',version.read_text(encoding='utf8')) if version.exists() else None
  checked=found[1] if found else datetime.datetime.fromtimestamp((base/'data.js').stat().st_mtime).astimezone().isoformat(timespec='seconds')
 build=re.search(r"const build='(\w+)'",(out/'Plenair.html').read_text(encoding='utf8'))[1]
 put(version,'plenairVersie('+json.dumps(dict(bouw=build,controle=checked),separators=(',',':'))+');\n')
 pack(out/'Plenair-web.zip',[(out/'Plenair.html','index.html'),(version,'versie.js')]+[(out/f'taal-{t}.js',f'taal-{t}.js') for t in TALEN if (out/f'taal-{t}.js').exists()]+[(base/n,n) for n in PICTURES])
if '--versie' in sys.argv:
 write_version(datetime.datetime.now().astimezone().isoformat(timespec='seconds'));sys.exit()
if cache.exists() and '--html' not in sys.argv:collect()
if '--data' in sys.argv:sys.exit()
if not (base/'index.html').exists():sys.exit()
site=(base/'index.html').read_text(encoding='utf8')
parts=[]
for name in ['data.js','laws.js','indexdata.js']:
 raw=(base/name).read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';')
 json.loads(raw)
 parts.append(raw)
for name in ['commissies.json','samenvattingen.json','dossiers.json']:
 parts.append((base/name).read_text(encoding='utf8'));json.loads(parts[-1])
payload=gzip.compress(('['+','.join(parts)+']').encode(),compresslevel=8,mtime=0)
site=site.replace('@@payload@@',base64.b64encode(payload).decode())
def woorden(naam):
 """Blokken van vier regels: Nederlands, Frans, Duits, Engels. Een regel die met # begint, is uitleg."""
 uit=[]
 for blok in re.split(r'\n\s*\n',(base/naam).read_text(encoding='utf8').replace('\r','').strip()):
  r=[x.strip() for x in blok.split('\n') if x.strip() and not x.startswith('# ')]
  if not r:continue
  if len(r)==1:r*=4  # overal hetzelfde
  assert len(r)==4,naam+': geen vier regels bij '+repr(r[:1])
  uit.append(r)
 keer=collections.Counter(r[0] for r in uit)
 assert not [k for k in keer if keer[k]>1],naam+': dubbel '+repr([k for k in keer if keer[k]>1][:5])
 return uit
lees=lambda n:json.loads((base/n).read_text(encoding='utf8')) if (base/n).exists() else {}
def spatie(t):return re.sub(r' (?=[?!:;»%€])','\u00a0',t).replace('« ','«\u00a0')  # Frans: vaste spatie voor deze leestekens
def streep(naam):return [l.split('|') for l in (base/naam).read_text(encoding='utf8').replace('\r','').split('\n') if l.strip() and not l.startswith('#')]
def vouw(s):return re.sub(r'\s+',' ',''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not unicodedata.combining(c)).replace('’',"'")).strip()
teksten,titels,zoek,taalbestanden=woorden('talen.txt'),woorden('titels.txt'),streep('zoekwoorden.txt'),{}
assert all(len(r)==4 for r in zoek),'zoekwoorden.txt: niet overal vier delen'
# De trefwoorden bij de dossiers komen uit EuroVoc en bestaan dus ook in de andere talen.
gekend,eurovoc={r[0] for r in teksten},{r[0]:r for r in streep('eurovoc.txt')}
teksten+=[[w]+eurovoc[vouw(w)][1:] for w in sorted({w for x in json.loads(parts[1]) for w in (x[10] if len(x)>10 else [])}-gekend) if vouw(w) in eurovoc]
for i,taal in enumerate(TALEN,1):
 pak=lambda rs:[[r[0],spatie(r[i]) if taal=='fr' else r[i]] for r in rs]
 inhoud=[pak(teksten),pak(titels),lees('vragen-fr.json') if taal=='fr' else {},{k:v for k,v in lees('samenvattingen-fr.json').items() if v} if taal=='fr' else {},[[r[0],r[i]] for r in zoek]]
 inhoud="plenairTaal('"+base64.b64encode(gzip.compress(json.dumps(inhoud,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=9,mtime=0)).decode()+"');\n"
 naam=('proef-' if '--proef' in sys.argv else '')+f'taal-{taal}.js'
 taalbestanden[taal]=naam+'?v='+hashlib.sha1(inhoud.encode()).hexdigest()[:8]
 if not (out/naam).exists() or (out/naam).read_text(encoding='utf8')!=inhoud:put(out/naam,inhoud)
site=site.replace('@@taalbestanden@@',json.dumps(taalbestanden,separators=(',',':')))
europa=json.dumps(json.loads((base/'europa.json').read_text(encoding='utf8')),ensure_ascii=False,separators=(',',':'))
site=site.replace('@@europa@@',base64.b64encode(gzip.compress(europa.encode(),compresslevel=9,mtime=0)).decode())
for name in ['icoon.svg','dossier.js','gedrag.js','stemtest.js','stellingen.js','live.js','explore.js','explore.css','site.css','app.js','parliament.js','home.js','home.css','week.js','week.css','koppen.js','wetgeving.js','zetels.js','begroting.js','geldkaart.js','eigen.js','geld.css','ministers.js','schoon.css','wegwijs.css','stemhal.css','europa.css','fiche.css','winter.css','wegwijs.js','stemhal.js','eu.js','europa.js','fiche.js','winter.js','talen.js','brand.png']:
 p=base/name
 val=base64.b64encode(p.read_bytes()).decode() if name.endswith(('.png','.webp')) else p.read_text(encoding='utf8')
 if name.endswith('.svg'):val=urllib.parse.quote(val.strip(),safe=" =:/,()'")
 site=site.replace('@@'+name+'@@',val)
site=site.replace('@@date@@',stamp.read_text())
MAAND='januari februari maart april mei juni juli augustus september oktober november december'.split()
voluit=lambda s:f'{int(s[8:10])} {MAAND[int(s[5:7])-1]} {s[:4]}'
site=site.replace('@@ledenlijst@@',voluit(json.loads(parts[2]).get('ledenlijst','2026-12-21'))).replace('@@europastand@@',voluit(json.loads(europa)['stand']))
rows,laws=[json.loads(p) for p in parts[:2]]
site=site.replace('@@laatsteplenaire@@',str(max(int(r[0][1:].split('-')[0]) for r in rows if r[0][0]=='P')))
site=site.replace('@@laatstedossier@@',max(x[0][1:] for x in laws if x[1]==1))
site=site.replace('@@bouw@@',hashlib.sha1(site.encode()).hexdigest()[:12])
assert '@@' not in re.sub(r'[A-Za-z0-9+/=]{200,}','',site),'niet ingevuld: '+str(re.findall(r'@@[\w.]+@@',site)[:3])
if '--proef' in sys.argv:
 put(out/'proef.html',site);sys.exit()
put(out/'Plenair.html',site)
for n in ['proef.html']+[f'proef-taal-{t}.js' for t in TALEN]:(out/n).unlink(missing_ok=True)
for n in PICTURES:
 if not (out/n).exists() or (out/n).read_bytes()!=(base/n).read_bytes():put(out/n,(base/n).read_bytes())
write_version()
build_code.approve()
pack(out/'Plenair-broncode.zip',[(base/name,name) for name in ['icoon.svg','favicon.ico','apple-touch-icon.png','deel.png','dossier.js','gedrag.js','stemtest.js','stellingen.js','opslag.py','verslag.py','sluiten.js','build_code.py','samenvatting.py','samenvattingen.json','koppen.py','indexdata.py','indexdata.js','explore.js','explore.css','build.py','fetch.py','parliament.js','laws.js','laws.py','sources.py','extract.py','index.html','site.css','app.js','brand.png','home.css','home.js','week.js','week.css','koppen.js','wetgeving.js','zetels.js','begroting.js','geldkaart.js','eigen.js','geld.css','geld.py','ministers.js','schoon.css','wegwijs.js','wegwijs.css','stemhal.js','stemhal.css','eu.js','europa.js','europa.css','fiche.js','fiche.css','winter.js','winter.css','talen.js','talen.txt','gekozen.txt','titels.txt','zoekwoorden.txt','eurovoc.txt','ep.py','europa.py','europa.json','europa-titels.json','dossiers.py','dossiers.json','vragen-fr.json','samenvattingen-fr.json','kamer_fetch.py','kamer_vragen.py','kamer_commissies.py','commissies.json','ververs.py','net.py','live.js','automatisch.ps1','upload.ps1','upload-instellen.ps1','weekpost.js','test.js','README.md','data.js','snapshot.txt'] if (base/name).exists()])

